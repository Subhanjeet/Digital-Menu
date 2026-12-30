require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { testConnection } = require('./config/db');
const menuRoutes = require('./routes/menu');

const app = express();
const PORT = parseInt(process.env.PORT || '5000', 10);

app.disable('x-powered-by');

const defaultOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:5000',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  'http://127.0.0.1:5000'
];

const allowedOrigins = (process.env.CORS_ORIGINS || defaultOrigins.join(','))
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    // Allow non-browser / same-origin requests with no Origin header
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origin not allowed by CORS policy.'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Admin-Key']
}));

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Serve Standalone Admin Portal
app.use('/admin', express.static(path.join(__dirname, '../admin')));

// Serve Customer Frontend App
app.use(express.static(path.join(__dirname, '../frontend')));

// Health Check Endpoint
app.get('/api/status', async (req, res) => {
  const dbStatus = await testConnection();
  return res.status(200).json({
    data: {
      status: 'online',
      timestamp: new Date().toISOString(),
      database: dbStatus,
      isAuthRequired: Boolean(process.env.ADMIN_API_KEY) || process.env.NODE_ENV === 'production'
    },
    error: null
  });
});

// API Route Registration
app.use('/api', menuRoutes);

// Fallback for unknown API routes
app.use('/api/*', (req, res) => {
  return res.status(404).json({ data: null, error: 'API endpoint not found.' });
});

// Global error handler — never expose stack traces
app.use((err, req, res, _next) => {
  if (err && err.message === 'Origin not allowed by CORS policy.') {
    return res.status(403).json({ data: null, error: 'Origin not allowed.' });
  }
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ data: null, error: 'Invalid JSON request body.' });
  }
  return res.status(500).json({ data: null, error: 'Internal server error.' });
});

if (require.main === module) {
  app.listen(PORT, async () => {
    const dbStatus = await testConnection();
    process.stdout.write(`Menu System Backend running on port ${PORT} | ${dbStatus.message}\n`);
  });
}

module.exports = app;
