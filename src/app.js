const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const cors = require('cors');
const db = require('./db/pool');
const authRoutes = require('./routes/auth.routes');
const tourRoutes = require('./routes/tours.routes');
const stayRoutes = require('./routes/stays.routes');
const bookingRoutes = require('./routes/bookings.routes');
const paymentRoutes = require('./routes/payments.routes');
const reviewRoutes = require('./routes/reviews.routes');
const destinationRoutes = require('./routes/destinations.routes');
const eventRoutes = require('./routes/events.routes');
const { productRouter, orderRouter } = require('./routes/market.routes');
const adminRoutes = require('./routes/admin.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Render sits in front of the app as a reverse proxy: trust its X-Forwarded-For header
// so the rate limiter sees the real client IP instead of the proxy's.
app.set('trust proxy', 1);

// Security headers. The Content-Security-Policy only allows scripts, styles and fonts
// from our own site and the Bootstrap CDN, which blocks injected third-party scripts (XSS).
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'],
        styleSrc: ["'self'", 'https://cdn.jsdelivr.net', 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://cdn.jsdelivr.net', 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:'],
        mediaSrc: ["'self'"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
  })
);

// CORS: the frontend is served by this same app, so only our own origin is allowed.
// Requests from any other website cannot read our API responses.
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:3000').split(',');
app.use(cors({ origin: allowedOrigins, credentials: true }));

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
app.use('/api/tours', tourRoutes);
app.use('/api/stays', stayRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/destinations', destinationRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/products', productRouter);
app.use('/api/orders', orderRouter);
app.use('/api/admin', adminRoutes);

// Unknown API routes -> JSON 404 (instead of an HTML page)
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use(errorHandler); // must be the last app.use

module.exports = app;
