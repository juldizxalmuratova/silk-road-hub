// Usage: router.post('/', requireAuth, requireRole('agency', 'admin'), handler)
// 401 = not logged in (handled by requireAuth), 403 = logged in but not allowed.
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to do this' });
    }
    next();
  };
}

module.exports = requireRole;
