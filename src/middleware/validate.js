const { validationResult } = require('express-validator');

// Runs after express-validator rules: stops the request with 400 if any field is invalid.
function validate(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: result.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}

module.exports = validate;
