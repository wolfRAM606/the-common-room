const router = require('express').Router();
const {
  createComplaint, listComplaints, getComplaint,
  updateStatus, updateComplaint, getHistory,
} = require('../controllers/complaintsController');
const { authenticate, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

// All routes require authentication
router.use(authenticate);

router.post('/', authorize('RESIDENT'), upload.single('photo'), createComplaint);
router.get('/', listComplaints);
router.get('/:id', getComplaint);
router.get('/:id/history', getHistory);

// Admin-only operations
router.post('/:id/status', authorize('ADMIN'), updateStatus);
router.patch('/:id', authorize('ADMIN'), updateComplaint);

module.exports = router;
