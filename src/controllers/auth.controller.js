const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db/pool');

const SALT_ROUNDS = 12;
// Used when the email does not exist, so a wrong email takes as long as a wrong password
// (stops attackers from discovering which emails are registered by measuring response time).
const DUMMY_HASH = '$2b$12$Yua11yT8HuPWYSxwtX8AMeDMK/XnRrgpW12vT0AskyV3.JmDPPPOi';

const cookieOptions = {
  httpOnly: true,                                  // JavaScript in the browser cannot read it (XSS protection)
  secure: process.env.NODE_ENV === 'production',   // only sent over HTTPS in production
  sameSite: 'strict',                              // not sent on requests from other sites (CSRF protection)
  maxAge: 24 * 60 * 60 * 1000,                     // 1 day, same as the JWT
};

function publicUser(row) {
  return { id: row.id, fullName: row.full_name, email: row.email, role: row.role };
}

function signToken(user) {
  return jwt.sign({ role: user.role }, process.env.JWT_SECRET, {
    subject: String(user.id),
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    algorithm: 'HS256',
  });
}

// POST /api/auth/register
async function register(req, res) {
  const { fullName, email, password, role, businessName, phone, city } = req.body;
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  // A transaction: the user and their agency/shop are created together, or not at all.
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, full_name, email, role`,
      [fullName, email, passwordHash, role]
    );
    const user = rows[0];

    if (role === 'agency') {
      await client.query(
        'INSERT INTO agencies (owner_id, name, phone) VALUES ($1, $2, $3)',
        [user.id, businessName, phone || null]
      );
    } else if (role === 'seller') {
      await client.query(
        'INSERT INTO sellers (owner_id, shop_name, phone, city) VALUES ($1, $2, $3, $4)',
        [user.id, businessName, phone || null, city || null]
      );
    }
    await client.query('COMMIT');

    res.cookie('token', signToken(user), cookieOptions);
    res.status(201).json({ user: publicUser(user) });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    throw err; // goes to the central error handler
  } finally {
    client.release(); // always give the connection back to the pool
  }
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.body;
  const { rows } = await db.query(
    'SELECT id, full_name, email, role, password_hash FROM users WHERE email = $1',
    [email]
  );
  const user = rows[0];

  const passwordOk = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !passwordOk) {
    // Same message for both cases: do not reveal whether the email exists.
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  res.cookie('token', signToken(user), cookieOptions);
  res.json({ user: publicUser(user) });
}

// POST /api/auth/logout
function logout(req, res) {
  res.clearCookie('token', { ...cookieOptions, maxAge: undefined });
  res.json({ message: 'Logged out' });
}

// GET /api/auth/me  (returns { user: null } for guests)
async function me(req, res) {
  if (!req.user) return res.json({ user: null });
  const { rows } = await db.query(
    `SELECT u.id, u.full_name, u.email, u.role,
            a.status AS agency_status, s.status AS seller_status,
            EXISTS (SELECT 1 FROM homestays h WHERE h.host_id = u.id) AS is_host
     FROM users u
     LEFT JOIN agencies a ON a.owner_id = u.id
     LEFT JOIN sellers  s ON s.owner_id = u.id
     WHERE u.id = $1`,
    [req.user.id]
  );
  if (!rows[0]) {
    res.clearCookie('token');
    return res.json({ user: null }); // account was deleted: treat as logged out
  }
  const row = rows[0];
  res.json({
    user: {
      ...publicUser(row),
      agencyStatus: row.agency_status,
      sellerStatus: row.seller_status,
      isHost: row.is_host,
    },
  });
}

module.exports = { register, login, logout, me };
