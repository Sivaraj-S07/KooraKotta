// Centralizes the httpOnly session-cookie settings so login, register, and
// email-change all issue an identical, secure cookie.
const COOKIE_NAME = "token";

function msFromExpiry(expiresIn) {
  // Supports the same values as jsonwebtoken's expiresIn (e.g. "7d", "12h").
  const match = /^(\d+)([smhd])$/.exec(expiresIn || "7d");
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const value = Number(match[1]);
  const unit = match[2];
  const unitMs = { s: 1000, m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000 };
  return value * unitMs[unit];
}

// SameSite policy is configurable because it depends on your deployment
// topology:
//   - Single domain (this backend serves the built frontend itself, e.g.
//     the render.yaml Blueprint in this repo) -> "lax" is correct and is
//     the default.
//   - Split deployment (frontend on Vercel, backend on Render/etc. — two
//     different domains) -> the cookie is being sent cross-site, so it
//     MUST be "none". Set COOKIE_SAMESITE=none in the backend's env vars
//     in that case. Browsers require Secure whenever SameSite=None, which
//     is why `secure` below is forced on automatically for that case.
const SAME_SITE = (process.env.COOKIE_SAMESITE || "lax").toLowerCase();
const SECURE = process.env.NODE_ENV === "production" || SAME_SITE === "none";

function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: SECURE,
    sameSite: SAME_SITE,
    maxAge: msFromExpiry(process.env.JWT_EXPIRES_IN),
    path: "/",
  });
}

function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: SECURE,
    sameSite: SAME_SITE,
    path: "/",
  });
}

module.exports = { COOKIE_NAME, setAuthCookie, clearAuthCookie };
