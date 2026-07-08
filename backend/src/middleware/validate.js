const { validationResult } = require("express-validator");

// Shared helper: runs after express-validator check(...) middlewares and
// short-circuits with a clean 400 if any of them failed. Centralizing this
// keeps every route's error shape consistent.
function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg, errors: errors.array() });
  }
  next();
}

module.exports = { validate };
