const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL, // SSL comes from sslmode=verify-full in the URL
  max: 5,                    // small pool: enough for a free-tier app
  idleTimeoutMillis: 30000,  // close connections idle for 30 s
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL error:', err.message);
});

module.exports = {
  query: (text, params) => pool.query(text, params), // params = $1, $2... (prevents SQL injection)
  pool,
};
