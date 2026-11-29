const { Pool } = require('pg');
require('dotenv').config();

// Supabase exige conexión SSL. En producción (Render) pon DB_SSL=true.
// En local (PostgreSQL sin SSL) simplemente no definas DB_SSL.
const pool = new Pool({
  host:     process.env.DB_HOST,
  port:     process.env.DB_PORT,
  database: process.env.DB_NAME,
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl:      process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  max:      10,
});

pool.on('error', (err) => {
  console.error('PostgreSQL pool error:', err);
});

module.exports = pool;
