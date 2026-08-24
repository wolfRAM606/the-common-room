const router = require('express').Router();
const { listNotices, createNotice, updateNotice, deleteNotice } = require('../controllers/noticesController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

router.get('/', listNotices);
router.post('/', authorize('ADMIN'), createNotice);
router.patch('/:id', authorize('ADMIN'), updateNotice);
router.delete('/:id', authorize('ADMIN'), deleteNotice);

module.exports = router;
