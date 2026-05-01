const { query } = require('../db');

exports.getAll = async (req, res) => {
  try {
    const { dept, status, search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const params = [];
    const conditions = [];

    if (dept) { params.push(dept); conditions.push(`e.department_id = $${params.length}`); }
    if (status) { params.push(status); conditions.push(`e.status = $${params.length}`); }
    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(e.first_name ILIKE $${params.length} OR e.last_name ILIKE $${params.length} OR e.email ILIKE $${params.length} OR e.employee_number ILIKE $${params.length})`);
    }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

    const result = await query(`
      SELECT e.*, d.name as department_name,
             m.first_name || ' ' || m.last_name as manager_name,
             COUNT(*) OVER() as total_count
      FROM employees e
      LEFT JOIN departments d ON e.department_id = d.id
      LEFT JOIN employees m ON e.manager_id = m.id
      ${where}
      ORDER BY e.last_name, e.first_name
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `, [...params, limit, offset]);

    const total = result.rows[0]?.total_count || 0;
    res.json({
      data: result.rows,
      pagination: { page: Number(page), limit: Number(limit), total: Number(total), pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getById = async (req, res) => {
  try {
    const result = await query(`
      SELECT e.*, d.name as department_name,
             m.first_name || ' ' || m.last_name as manager_name
      FROM employees e
      LEFT JOIN departments d ON e.department_id = d.id
      LEFT JOIN employees m ON e.manager_id = m.id
      WHERE e.id = $1
    `, [req.params.id]);

    if (!result.rows.length) return res.status(404).json({ error: 'Employee not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.create = async (req, res) => {
  try {
    const {
      employee_number, first_name, last_name, id_number, date_of_birth,
      gender, race_group, disability, disability_desc, email, phone,
      address, province, department_id, job_title, job_level, employment_type,
      start_date, basic_salary, manager_id, bank_name, bank_account, bank_branch_code,
      tax_number, uif_number
    } = req.body;

    const result = await query(`
      INSERT INTO employees (
        employee_number, first_name, last_name, id_number, date_of_birth,
        gender, race_group, disability, disability_desc, email, phone,
        address, province, department_id, job_title, job_level, employment_type,
        start_date, basic_salary, manager_id, bank_name, bank_account, bank_branch_code,
        tax_number, uif_number
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25)
      RETURNING *
    `, [employee_number, first_name, last_name, id_number, date_of_birth,
        gender, race_group, disability || false, disability_desc, email, phone,
        address, province, department_id, job_title, job_level, employment_type || 'Permanent',
        start_date, basic_salary, manager_id, bank_name, bank_account, bank_branch_code,
        tax_number, uif_number]);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Employee number or email already exists' });
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.update = async (req, res) => {
  try {
    const allowed = ['first_name','last_name','phone','address','province','department_id',
      'job_title','job_level','employment_type','status','basic_salary','manager_id',
      'bank_name','bank_account','bank_branch_code','disability','disability_desc'];
    const updates = [];
    const params = [];

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        params.push(req.body[key]);
        updates.push(`${key} = $${params.length}`);
      }
    }
    if (!updates.length) return res.status(400).json({ error: 'No valid fields to update' });

    params.push(req.params.id);
    updates.push(`updated_at = NOW()`);

    const result = await query(
      `UPDATE employees SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING *`,
      params
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Employee not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.terminate = async (req, res) => {
  try {
    const { end_date, reason } = req.body;
    const result = await query(
      `UPDATE employees SET status = 'Terminated', end_date = $1, updated_at = NOW()
       WHERE id = $2 RETURNING *`,
      [end_date || new Date(), req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Employee not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getStats = async (req, res) => {
  try {
    const [headcount, byRace, byGender, byDept, byStatus] = await Promise.all([
      query(`SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE status='Active') as active FROM employees`),
      query(`SELECT race_group, COUNT(*) as count FROM employees WHERE status='Active' GROUP BY race_group`),
      query(`SELECT gender, COUNT(*) as count FROM employees WHERE status='Active' GROUP BY gender`),
      query(`SELECT d.name, COUNT(e.id) as count FROM departments d LEFT JOIN employees e ON d.id = e.department_id AND e.status='Active' GROUP BY d.name ORDER BY count DESC`),
      query(`SELECT status, COUNT(*) as count FROM employees GROUP BY status`),
    ]);

    res.json({
      headcount: headcount.rows[0],
      byRace: byRace.rows,
      byGender: byGender.rows,
      byDept: byDept.rows,
      byStatus: byStatus.rows,
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};
