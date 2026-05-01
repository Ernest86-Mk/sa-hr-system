const { query } = require('../db');

exports.getRequests = async (req, res) => {
  try {
    const { status, employeeId, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const params = [];
    const conditions = [];

    // Employees only see their own leave
    if (req.user.role === 'employee') {
      params.push(req.user.employee_id);
      conditions.push(`lr.employee_id = $${params.length}`);
    } else if (employeeId) {
      params.push(employeeId);
      conditions.push(`lr.employee_id = $${params.length}`);
    }

    if (status) { params.push(status); conditions.push(`lr.status = $${params.length}`); }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

    const result = await query(`
      SELECT lr.*, lt.name as leave_type_name, lt.paid,
             e.first_name || ' ' || e.last_name as employee_name,
             e.department_id,
             d.name as department_name,
             COUNT(*) OVER() as total_count
      FROM leave_requests lr
      JOIN leave_types lt ON lr.leave_type_id = lt.id
      JOIN employees e ON lr.employee_id = e.id
      LEFT JOIN departments d ON e.department_id = d.id
      ${where}
      ORDER BY lr.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `, [...params, limit, offset]);

    const total = result.rows[0]?.total_count || 0;
    res.json({ data: result.rows, pagination: { page: Number(page), limit: Number(limit), total: Number(total) } });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.createRequest = async (req, res) => {
  try {
    const { leave_type_id, from_date, to_date, reason } = req.body;
    const employeeId = req.user.employee_id;

    if (!employeeId) return res.status(400).json({ error: 'No employee profile linked to this account' });
    if (!leave_type_id || !from_date || !to_date) return res.status(400).json({ error: 'Leave type, start and end date required' });

    const from = new Date(from_date);
    const to = new Date(to_date);
    if (to < from) return res.status(400).json({ error: 'End date must be after start date' });

    // Calculate working days (simple — Mon–Fri)
    let workDays = 0;
    const cur = new Date(from);
    while (cur <= to) {
      const day = cur.getDay();
      if (day !== 0 && day !== 6) workDays++;
      cur.setDate(cur.getDate() + 1);
    }

    // Check balance
    const balance = await query(
      `SELECT balance_days, used_days FROM leave_balances
       WHERE employee_id = $1 AND leave_type_id = $2 AND year = EXTRACT(YEAR FROM NOW())`,
      [employeeId, leave_type_id]
    );

    if (balance.rows.length) {
      const available = balance.rows[0].balance_days - balance.rows[0].used_days;
      if (workDays > available) {
        return res.status(400).json({ error: `Insufficient leave balance. Available: ${available} days, Requested: ${workDays} days` });
      }
    }

    const result = await query(`
      INSERT INTO leave_requests (employee_id, leave_type_id, from_date, to_date, days_requested, reason)
      VALUES ($1, $2, $3, $4, $5, $6) RETURNING *
    `, [employeeId, leave_type_id, from_date, to_date, workDays, reason]);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.approveReject = async (req, res) => {
  try {
    const { action, rejection_reason } = req.body;
    const { id } = req.params;

    if (!['approve', 'reject'].includes(action)) return res.status(400).json({ error: 'Action must be approve or reject' });

    const lr = await query('SELECT * FROM leave_requests WHERE id = $1', [id]);
    if (!lr.rows.length) return res.status(404).json({ error: 'Leave request not found' });
    if (lr.rows[0].status !== 'Pending') return res.status(400).json({ error: 'Request is not pending' });

    const status = action === 'approve' ? 'Approved' : 'Rejected';
    const result = await query(`
      UPDATE leave_requests SET status=$1, approved_by=$2, approved_at=NOW(), rejection_reason=$3, updated_at=NOW()
      WHERE id=$4 RETURNING *
    `, [status, req.user.id, rejection_reason || null, id]);

    // Deduct from balance if approved
    if (status === 'Approved') {
      const req2 = lr.rows[0];
      await query(`
        UPDATE leave_balances SET used_days = used_days + $1
        WHERE employee_id = $2 AND leave_type_id = $3 AND year = EXTRACT(YEAR FROM NOW())
      `, [req2.days_requested, req2.employee_id, req2.leave_type_id]);
    }

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getBalances = async (req, res) => {
  try {
    const empId = req.params.employeeId || req.user.employee_id;
    const result = await query(`
      SELECT lb.*, lt.name as leave_type_name, lt.paid, lt.bcea_reference,
             lb.balance_days - lb.used_days as available_days
      FROM leave_balances lb
      JOIN leave_types lt ON lb.leave_type_id = lt.id
      WHERE lb.employee_id = $1 AND lb.year = EXTRACT(YEAR FROM NOW())
    `, [empId]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getLeaveTypes = async (req, res) => {
  try {
    const result = await query('SELECT * FROM leave_types WHERE active = true ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};
