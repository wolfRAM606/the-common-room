const router = require('express').Router();
const path = require('path');
const { authenticate } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

// POST /api/uploads/photo
// For uploading photos separate from complaint creation (e.g. for future use)
router.post('/photo', authenticate, upload.single('photo'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  const photoUrl = `/uploads/${req.file.filename}`;
  res.json({
    photoUrl,
    filename: req.file.filename,
    originalName: req.file.originalname,
    size: req.file.size,
    mimetype: req.file.mimetype,
  });
});

module.exports = router;
