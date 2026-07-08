const jwt = require("jsonwebtoken");

function extractToken(req) {
  // Prefer the httpOnly cookie (the app's primary auth mechanism). Falling
  // back to a Bearer header keeps this middleware usable for non-browser
  // API clients (mobile apps, Postman, server-to-server calls) that can't
  // hold cookies.
  if (req.cookies && req.cookies.token) return req.cookies.token;
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
}

function authenticate(req, res, next) {
  const token = extractToken(req);

  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // { id, role, email }
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }
    next();
  };
}

// Attaches req.user if a valid token is present, but doesn't block the request.
function optionalAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) return next();
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    /* ignore invalid token for optional auth */
  }
  next();
}

module.exports = { authenticate, requireRole, optionalAuth };
