// Central error handler: every error thrown in a route ends up here.
// Express 5 forwards errors from async route handlers automatically.
function errorHandler(err, req, res, next) {
  // PostgreSQL error codes -> meaningful HTTP status codes
  if (err.code === '23505') {               // unique_violation (e.g. email already used)
    return res.status(409).json({ error: 'This record already exists' });
  }
  if (err.code === '23503') {               // foreign_key_violation
    return res.status(409).json({ error: 'This record is linked to other data' });
  }
  if (err.code === '23514' || err.code === '22P02') { // check_violation / invalid input
    return res.status(400).json({ error: 'Invalid data' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body too large' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON' });
  }

  const status = err.status || 500;
  if (status >= 500) console.error(err);    // log details on the server only
  res.status(status).json({
    error: status >= 500 ? 'Something went wrong' : err.message, // never leak stack traces
  });
}

module.exports = errorHandler;
