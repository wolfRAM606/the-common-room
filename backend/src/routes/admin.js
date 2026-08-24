const router = require('express').Router();
const { getDashboard, getAnalytics, getSettings, updateSettings } = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('ADMIN'));

router.get('/dashboard', getDashboard);
router.get('/analytics', getAnalytics);
router.get('/settings', getSettings);
router.patch('/settings', updateSettings);

module.exports = router;
