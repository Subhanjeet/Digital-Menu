const express = require('express');
const cors = require('cors');
const { testConnection } = require('./config/database');
const menuRoutes = require('./routes/menuRoutes');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend integration
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const path = require('path');

// Serve Shared Dish Assets
app.use('/images', express.static(path.join(__dirname, '../frontend/images')));
app.use('/admin/images', express.static(path.join(__dirname, '../admin/images')));

// Serve Standalone Admin Portal
app.use('/admin', express.static(path.join(__dirname, '../admin')));

// Serve Customer Frontend App
app.use(express.static(path.join(__dirname, '../frontend')));

// Disable caching for API responses to guarantee live sync
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  next();
});

// API Route Registration
app.use('/api', menuRoutes);

// Health Check Endpoint
app.get('/api/status', async (req, res) => {
  const dbStatus = await testConnection();
  return res.status(200).json({
    data: {
      status: 'online',
      timestamp: new Date().toISOString(),
      database: dbStatus
    },
    error: null
  });
});


// Fallback for unknown API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ data: null, error: 'API Endpoint not found.' });
});


// Start Express Server
app.listen(PORT, async () => {
  const dbStatus = await testConnection();
  console.log(`====================================================`);
  console.log(`  Menu System Backend Server running on port ${PORT}`);
  console.log(`  Database Status: ${dbStatus.message}`);
  console.log(`====================================================`);
});

module.exports = app;
