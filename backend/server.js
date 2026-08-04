const path = require('path');
// Centralized Node Module Resolution from Other Stuff/node_modules
module.paths.push(path.join(__dirname, '../Other Stuff/node_modules'));

const express = require('express');
const cors = require('cors');
const { testConnection } = require('./config/db');
const menuRoutes = require('./routes/menu');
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

// Fallback for unknown routes
app.use('*', (req, res) => {
  res.status(404).json({ data: null, error: 'Endpoint not found.' });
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
