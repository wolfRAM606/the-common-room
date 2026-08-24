const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const complaintRoutes = require('./routes/complaints');
const noticeRoutes = require('./routes/notices');
const adminRoutes = require('./routes/admin');
const uploadRoutes = require('./routes/uploads');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();

// CORS
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl) or matching dev/prod URLs
    if (!origin) return callback(null, true);
    if (process.env.FRONTEND_URL) {
      const allowed = process.env.FRONTEND_URL.split(',').map(s => s.trim());
      if (allowed.includes(origin) || allowed.includes('*')) return callback(null, true);
    }
    // Also allow any vercel.app preview domain or localhost by default
    if (origin.endsWith('.vercel.app') || origin.startsWith('http://localhost:')) {
      return callback(null, true);
    }
    callback(null, true);
  },
  credentials: true,
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static uploads (dev only)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/notices', noticeRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/uploads', uploadRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', product: 'The Common Room', version: '1.0.0' });
});

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use(errorHandler);

const PORT = process.env.PORT || 4000;

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`The Common Room API running on port ${PORT}`);
  });
}

module.exports = app;
