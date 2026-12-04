const jwt = require('jsonwebtoken');

// Like requireAuth, but never blocks: sets req.user if a valid cookie is present.
// Used on public pages that show extra data to owners (e.g. draft tours).
function optionalAuth(req, res, next) {
  const token = req.cookies.token;
  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
      req.user = { id: Number(payload.sub), role: payload.role };
    } catch (err) {
      // invalid or expired token: continue as a guest
    }
  }
  next();
}

module.exports = optionalAuth;
