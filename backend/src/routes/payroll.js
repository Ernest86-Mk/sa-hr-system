const router = require('express').Router();
const c = require('../controllers/payroll');
const { authenticate, isHR } = require('../middleware/auth');

router.use(authenticate);
router.get('/runs',                    isHR, c.getPayrollRuns);
router.get('/stats',                   isHR, c.getPayrollStats);
router.post('/run',                    isHR, c.runPayroll);
router.get('/calculate/:id',           isHR, c.calculateForEmployee);
router.get('/payslips/:employeeId',    c.getPayslips);

module.exports = router;
