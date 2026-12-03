const { rateLimit } = require('express-rate-limit');

// Slows down password guessing: max 10 FAILED login/register attempts per IP every 15 minutes.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8', // sends RateLimit headers so clients know the limit
  legacyHeaders: false,
  skipSuccessfulRequests: true, // only failed attempts count towards the limit
  message: { error: 'Too many attempts, please try again in 15 minutes' },
});

module.exports = { authLimiter };
