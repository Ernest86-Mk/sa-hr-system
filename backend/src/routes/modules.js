const router = require('express').Router();
const { query } = require('../db');
const { authenticate, isHR } = require('../middleware/auth');

router.use(authenticate);

// ─── PERFORMANCE ────────────────────────────────────────────────────────────
router.get('/performance', isHR, async (req, res) => {
  const result = await query(`
    SELECT pr.*, e.first_name || ' ' || e.last_name as employee_name,
           r.first_name || ' ' || r.last_name as reviewer_name
    FROM performance_reviews pr
    JOIN employees e ON pr.employee_id = e.id
    LEFT JOIN employees r ON pr.reviewer_id = r.id
    ORDER BY pr.review_date DESC LIMIT 50`);
  res.json(result.rows);
});

router.post('/performance', isHR, async (req, res) => {
  const { employee_id, reviewer_id, review_period, review_date, overall_rating, kpi_score, comments, pip_required } = req.body;
  const result = await query(`
    INSERT INTO performance_reviews (employee_id, reviewer_id, review_period, review_date, overall_rating, kpi_score, comments, pip_required, status)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'Submitted') RETURNING *`,
    [employee_id, reviewer_id, review_period, review_date, overall_rating, kpi_score, comments, pip_required || false]);
  res.status(201).json(result.rows[0]);
});

// ─── RECRUITMENT ────────────────────────────────────────────────────────────
router.get('/jobs', async (req, res) => {
  const result = await query(`
    SELECT jp.*, d.name as department_name
    FROM job_postings jp
    LEFT JOIN departments d ON jp.department_id = d.id
    ORDER BY jp.created_at DESC`);
  res.json(result.rows);
});

router.post('/jobs', isHR, async (req, res) => {
  const { title, department_id, location, employment_type, salary_min, salary_max, description, requirements, ee_targeted, ee_target_group, closing_date } = req.body;
  const result = await query(`
    INSERT INTO job_postings (title, department_id, location, employment_type, salary_min, salary_max, description, requirements, ee_targeted, ee_target_group, status, posted_by, posted_at, closing_date)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'Active',$11,NOW(),$12) RETURNING *`,
    [title, department_id, location, employment_type, salary_min, salary_max, description, requirements, ee_targeted || false, ee_target_group, req.user.id, closing_date]);
  res.status(201).json(result.rows[0]);
});

router.get('/jobs/:id/applications', isHR, async (req, res) => {
  const result = await query(`SELECT * FROM job_applications WHERE job_posting_id = $1 ORDER BY created_at DESC`, [req.params.id]);
  res.json(result.rows);
});

// ─── DISCIPLINARY ───────────────────────────────────────────────────────────
router.get('/disciplinary', isHR, async (req, res) => {
  const result = await query(`
    SELECT dc.*, e.first_name || ' ' || e.last_name as employee_name, d.name as department_name
    FROM disciplinary_cases dc
    JOIN employees e ON dc.employee_id = e.id
    LEFT JOIN departments d ON e.department_id = d.id
    ORDER BY dc.created_at DESC`);
  res.json(result.rows);
});

router.post('/disciplinary', isHR, async (req, res) => {
  const { employee_id, case_type, charge, severity, lra_reference, hearing_date, notes } = req.body;
  const result = await query(`
    INSERT INTO disciplinary_cases (employee_id, case_type, charge, severity, lra_reference, hearing_date, notes, initiated_by)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [employee_id, case_type, charge, severity, lra_reference, hearing_date, notes, req.user.id]);
  res.status(201).json(result.rows[0]);
});

router.put('/disciplinary/:id', isHR, async (req, res) => {
  const { stage, outcome, sanction, notes } = req.body;
  const result = await query(`
    UPDATE disciplinary_cases SET stage=$1, outcome=$2, sanction=$3, notes=$4, updated_at=NOW()
    WHERE id=$5 RETURNING *`, [stage, outcome, sanction, notes, req.params.id]);
  res.json(result.rows[0]);
});

// ─── TRAINING ───────────────────────────────────────────────────────────────
router.get('/training', async (req, res) => {
  const result = await query(`SELECT * FROM training_programs ORDER BY deadline ASC`);
  res.json(result.rows);
});

router.post('/training', isHR, async (req, res) => {
  const { name, provider, seta, nqf_level, duration_days, cost_per_head, deadline, wsap_included } = req.body;
  const result = await query(`
    INSERT INTO training_programs (name, provider, seta, nqf_level, duration_days, cost_per_head, deadline, wsap_included)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [name, provider, seta, nqf_level, duration_days, cost_per_head, deadline, wsap_included !== false]);
  res.status(201).json(result.rows[0]);
});

// ─── EMPLOYMENT EQUITY ──────────────────────────────────────────────────────
router.get('/equity/report', isHR, async (req, res) => {
  const [byRaceGender, byLevel, disability] = await Promise.all([
    query(`SELECT race_group, gender, COUNT(*) as count FROM employees WHERE status='Active' GROUP BY race_group, gender ORDER BY race_group, gender`),
    query(`SELECT job_level, race_group, COUNT(*) as count FROM employees WHERE status='Active' GROUP BY job_level, race_group`),
    query(`SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE disability=true) as disabled FROM employees WHERE status='Active'`),
  ]);
  res.json({ byRaceGender: byRaceGender.rows, byLevel: byLevel.rows, disability: disability.rows[0] });
});

// ─── OHSA ───────────────────────────────────────────────────────────────────
router.get('/incidents', isHR, async (req, res) => {
  const result = await query(`SELECT si.*, u.email as reported_by_email FROM safety_incidents si LEFT JOIN users u ON si.reported_by = u.id ORDER BY si.incident_date DESC`);
  res.json(result.rows);
});

router.post('/incidents', async (req, res) => {
  const { incident_date, incident_type, location, description, severity, employees_involved } = req.body;
  const result = await query(`
    INSERT INTO safety_incidents (incident_date, incident_type, location, description, severity, employees_involved, reported_by)
    VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [incident_date, incident_type, location, description, severity, employees_involved, req.user.id]);
  res.status(201).json(result.rows[0]);
});

router.put('/incidents/:id', isHR, async (req, res) => {
  const { investigation_notes, corrective_action, status } = req.body;
  const result = await query(`
    UPDATE safety_incidents SET investigation_notes=$1, corrective_action=$2, status=$3, updated_at=NOW()
    WHERE id=$4 RETURNING *`, [investigation_notes, corrective_action, status, req.params.id]);
  res.json(result.rows[0]);
});

// ─── SURVEYS / ENGAGEMENT ───────────────────────────────────────────────────
router.get('/surveys', async (req, res) => {
  const result = await query(`SELECT s.*, COUNT(sr.id) as response_count FROM surveys s LEFT JOIN survey_responses sr ON s.id = sr.survey_id GROUP BY s.id ORDER BY s.created_at DESC`);
  res.json(result.rows);
});

router.post('/surveys', isHR, async (req, res) => {
  const { title, type, start_date, end_date } = req.body;
  const result = await query(`INSERT INTO surveys (title, type, start_date, end_date, status, created_by) VALUES ($1,$2,$3,$4,'Active',$5) RETURNING *`, [title, type || 'Pulse', start_date, end_date, req.user.id]);
  res.status(201).json(result.rows[0]);
});

router.post('/surveys/:id/respond', authenticate, async (req, res) => {
  const { nps_score, responses } = req.body;
  const result = await query(`INSERT INTO survey_responses (survey_id, employee_id, nps_score, responses) VALUES ($1,$2,$3,$4) RETURNING *`, [req.params.id, req.user.employee_id, nps_score, responses]);
  res.status(201).json(result.rows[0]);
});

// ─── DEPARTMENTS ─────────────────────────────────────────────────────────────
router.get('/departments', async (req, res) => {
  const result = await query(`SELECT d.*, COUNT(e.id) as employee_count FROM departments d LEFT JOIN employees e ON d.id = e.department_id AND e.status='Active' GROUP BY d.id ORDER BY d.name`);
  res.json(result.rows);
});

// ─── DASHBOARD SUMMARY ───────────────────────────────────────────────────────
router.get('/dashboard', isHR, async (req, res) => {
  const [headcount, pending_leave, open_jobs, incidents_ytd, open_cases] = await Promise.all([
    query(`SELECT COUNT(*) FILTER (WHERE status='Active') as active, COUNT(*) as total FROM employees`),
    query(`SELECT COUNT(*) as count FROM leave_requests WHERE status='Pending'`),
    query(`SELECT COUNT(*) as count FROM job_postings WHERE status IN ('Active','Interviewing')`),
    query(`SELECT COUNT(*) as count FROM safety_incidents WHERE EXTRACT(YEAR FROM incident_date) = EXTRACT(YEAR FROM NOW())`),
    query(`SELECT COUNT(*) as count FROM disciplinary_cases WHERE stage NOT IN ('Closed')`),
  ]);
  res.json({
    headcount: headcount.rows[0],
    pending_leave: pending_leave.rows[0].count,
    open_jobs: open_jobs.rows[0].count,
    incidents_ytd: incidents_ytd.rows[0].count,
    open_cases: open_cases.rows[0].count,
  });
});

module.exports = router;
