const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const db = require('./db/pool');
const authRoutes = require('./routes/auth.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Render sits in front of the app as a reverse proxy: trust its X-Forwarded-For header
// so the rate limiter sees the real client IP instead of the proxy's.
app.set('trust proxy', 1);

app.use(express.json({ limit: '10kb' })); // reject huge request bodies
app.use(cookieParser());                  // makes req.cookies available (JWT cookie)
app.use(express.static(path.join(__dirname, '..', 'public')));

// Health check: used by Render to see if the app AND the database are reachable
app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected', time: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({ status: 'error', database: 'unreachable' });
  }
});

app.use('/api/auth', authRoutes);

// Unknown API routes -> JSON 404 (instead of an HTML page)
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use(errorHandler); // must be the last app.use

module.exports = app;
