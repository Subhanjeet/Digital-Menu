/**
 * Database Connection & Connection Pool Setup
 * Handles MySQL database connection pooling and connection health checks.
 */

const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'menu_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

let pool = null;

function getPool() {
  if (!pool) {
    pool = mysql.createPool(dbConfig);
  }
  return pool;
}

/**
 * Verify Database Connection Status
 */
async function testConnection() {
  try {
    const connection = await getPool().getConnection();
    connection.release();
    return { isConnected: true, message: 'Connected to MySQL Database successfully.' };
  } catch (error) {
    return { isConnected: false, message: 'MySQL connection offline. Operating with fallback data mode.' };
  }
}

module.exports = {
  getPool,
  get pool() {
    return getPool();
  },
  testConnection
};
