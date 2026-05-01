const { query } = require('../db');

// ─── SARS 2024/25 TAX TABLES ───────────────────────────────────────────────
const TAX_BRACKETS = [
  { min: 0,       max: 237100,  base: 0,      rate: 0.18 },
  { min: 237101,  max: 370500,  base: 42678,  rate: 0.26 },
  { min: 370501,  max: 512800,  base: 77362,  rate: 0.31 },
  { min: 512801,  max: 673000,  base: 121475, rate: 0.36 },
  { min: 673001,  max: 857900,  base: 179147, rate: 0.39 },
  { min: 857901,  max: 1817000, base: 251258, rate: 0.41 },
  { min: 1817001, max: Infinity,base: 644489, rate: 0.45 },
];

const PRIMARY_REBATE = 17235;
const UIF_RATE = 0.01;
const UIF_CAP_MONTHLY = 177.12;
const SDL_RATE = 0.01;

function calcPAYE(monthlyGross) {
  const annual = monthlyGross * 12;
  const bracket = TAX_BRACKETS.find(b => annual >= b.min && annual <= b.max);
  if (!bracket) return 0;
  const annualTax = bracket.base + (annual - bracket.min) * bracket.rate;
  const afterRebate = Math.max(0, annualTax - PRIMARY_REBATE);
  return parseFloat((afterRebate / 12).toFixed(2));
}

function calcPayslip(grossSalary) {
  const paye = calcPAYE(grossSalary);
  const uifEmployee = parseFloat(Math.min(grossSalary * UIF_RATE, UIF_CAP_MONTHLY).toFixed(2));
  const uifEmployer = uifEmployee;
  const sdl = parseFloat((grossSalary * SDL_RATE).toFixed(2));
  const netPay = parseFloat((grossSalary - paye - uifEmployee).toFixed(2));
  return { gross_salary: grossSalary, paye, uif_employee: uifEmployee, uif_employer: uifEmployer, sdl, net_pay: netPay };
}

exports.calculateForEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const emp = await query('SELECT basic_salary, first_name, last_name, job_title FROM employees WHERE id = $1', [id]);
    if (!emp.rows.length) return res.status(404).json({ error: 'Employee not found' });
    const e = emp.rows[0];
    const calc = calcPayslip(parseFloat(e.basic_salary));
    res.json({ employee: { id, name: `${e.first_name} ${e.last_name}`, jobTitle: e.job_title }, ...calc });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.runPayroll = async (req, res) => {
  try {
    const { month, year } = req.body;
    if (!month || !year) return res.status(400).json({ error: 'Month and year required' });

    const existing = await query('SELECT id FROM payroll_runs WHERE period_month=$1 AND period_year=$2', [month, year]);
    if (existing.rows.length) return res.status(409).json({ error: 'Payroll already run for this period' });

    const employees = await query(`SELECT id, basic_salary FROM employees WHERE status = 'Active'`);
    const totals = { gross: 0, paye: 0, uif: 0, sdl: 0, net: 0 };

    const runResult = await query(`
      INSERT INTO payroll_runs (period_month, period_year, status, run_by, run_at)
      VALUES ($1, $2, 'Processing', $3, NOW()) RETURNING id
    `, [month, year, req.user.id]);

    const runId = runResult.rows[0].id;
    const taxYear = month >= 3 ? `${year}/${year + 1}` : `${year - 1}/${year}`;

    for (const emp of employees.rows) {
      const c = calcPayslip(parseFloat(emp.basic_salary));
      totals.gross += c.gross_salary;
      totals.paye += c.paye;
      totals.uif += c.uif_employee;
      totals.sdl += c.sdl;
      totals.net += c.net_pay;

      await query(`
        INSERT INTO payslips (payroll_run_id, employee_id, gross_salary, paye, uif_employee, uif_employer, sdl, net_pay, tax_year)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      `, [runId, emp.id, c.gross_salary, c.paye, c.uif_employee, c.uif_employer, c.sdl, c.net_pay, taxYear]);
    }

    await query(`
      UPDATE payroll_runs SET status='Completed', total_gross=$1, total_paye=$2, total_uif=$3, total_sdl=$4, total_net=$5
      WHERE id = $6
    `, [totals.gross, totals.paye, totals.uif, totals.sdl, totals.net, runId]);

    res.json({ message: 'Payroll completed', runId, employeesProcessed: employees.rows.length, totals });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getPayslips = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const result = await query(`
      SELECT p.*, pr.period_month, pr.period_year,
             e.first_name || ' ' || e.last_name as employee_name, e.job_title
      FROM payslips p
      JOIN payroll_runs pr ON p.payroll_run_id = pr.id
      JOIN employees e ON p.employee_id = e.id
      WHERE p.employee_id = $1
      ORDER BY pr.period_year DESC, pr.period_month DESC
    `, [employeeId]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getPayrollRuns = async (req, res) => {
  try {
    const result = await query(`
      SELECT pr.*, u.email as run_by_email
      FROM payroll_runs pr
      LEFT JOIN users u ON pr.run_by = u.id
      ORDER BY period_year DESC, period_month DESC
      LIMIT 24
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getPayrollStats = async (req, res) => {
  try {
    const result = await query(`
      SELECT
        SUM(basic_salary) as total_payroll,
        AVG(basic_salary) as avg_salary,
        MIN(basic_salary) as min_salary,
        MAX(basic_salary) as max_salary,
        COUNT(*) as headcount
      FROM employees WHERE status = 'Active'
    `);
    const stats = result.rows[0];
    const monthly = parseFloat(stats.total_payroll || 0);
    res.json({
      ...stats,
      estimated_monthly_paye: employees => calcPAYE(monthly / (employees || 1)),
      estimated_sdl: parseFloat((monthly * SDL_RATE).toFixed(2)),
      estimated_uif: Math.min(monthly * UIF_RATE, UIF_CAP_MONTHLY * parseFloat(stats.headcount)),
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};
