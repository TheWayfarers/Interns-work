const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Enable this only if your hosted PostgreSQL provider requires SSL.
  ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : false
});

pool.on('error', (err) => console.error('Unexpected PostgreSQL error:', err));
module.exports = pool;
