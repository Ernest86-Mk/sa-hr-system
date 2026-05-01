const router = require('express').Router();
const c = require('../controllers/leave');
const { authenticate, isHR } = require('../middleware/auth');

router.use(authenticate);
router.get('/types',                    c.getLeaveTypes);
router.get('/requests',                 c.getRequests);
router.post('/requests',                c.createRequest);
router.put('/requests/:id/decision',    isHR, c.approveReject);
router.get('/balances',                 c.getBalances);
router.get('/balances/:employeeId',     isHR, c.getBalances);

module.exports = router;
