const router = require('express').Router();
const c = require('../controllers/employees');
const { authenticate, isHR } = require('../middleware/auth');

router.use(authenticate);
router.get('/stats',          isHR, c.getStats);
router.get('/',               isHR, c.getAll);
router.get('/:id',            c.getById);
router.post('/',              isHR, c.create);
router.put('/:id',            isHR, c.update);
router.post('/:id/terminate', isHR, c.terminate);

module.exports = router;
