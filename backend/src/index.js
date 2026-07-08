require("dotenv").config();
require("express-async-errors");

const path = require("path");
const fs = require("fs");
const express = require("express");
const http = require("http");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const multer = require("multer");

const { initSocket } = require("./lib/socket");
const { startLockExpiryJob } = require("./jobs/expireLocks");

const authRoutes = require("./routes/auth");
const roomRoutes = require("./routes/rooms");
const bookingRoutes = require("./routes/bookings");
const adminRoutes = require("./routes/admin");
const adminEnquiriesRoutes = require("./routes/adminEnquiries");
const adminProfileRoutes = require("./routes/adminProfile");
const adminRoomTypesRoutes = require("./routes/adminRoomTypes");
const adminAmenitiesRoutes = require("./routes/adminAmenities");
const amenitiesRoutes = require("./routes/amenities");

const app = express();
const server = http.createServer(app);

// The public site and Admin Portal are now a single React app served from
// this same Express server (single-domain deployment), so cross-origin
// requests between them are no longer needed in production. CLIENT_URL /
// CORS_ORIGINS remain configurable for local dev (Vite on its own port) and
// for any preview/staging deployments that still run the frontend on a
// separate origin.
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
const EXTRA_ORIGINS = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);
const ALLOWED_ORIGINS = [CLIENT_URL, ...EXTRA_ORIGINS].filter(Boolean);

// contentSecurityPolicy is disabled because this server also serves the
// built React app's index.html, which includes a small inline script that
// applies the saved theme before React mounts (avoids a flash of the wrong
// theme). Helmet's default CSP would block that inline script. All other
// helmet protections (HSTS, X-Frame-Options, etc.) remain active.
app.use(helmet({ contentSecurityPolicy: false }));
app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no origin (curl, server-to-server, mobile,
      // same-origin requests in production) and any origin in the allow-list.
      if (!origin || ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());
app.use(morgan(process.env.NODE_ENV === "development" ? "dev" : "combined"));

const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 500 });
app.use("/api", apiLimiter);

app.get("/api/health", (req, res) => res.json({ status: "ok", time: new Date().toISOString() }));

// Serve uploaded room images.
app.use(
  "/uploads",
  (req, res, next) => {
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    next();
  },
  express.static(path.join(__dirname, "..", "uploads"))
);

app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin/enquiries", adminEnquiriesRoutes);
app.use("/api/admin/profile", adminProfileRoutes);
app.use("/api/admin/room-types", adminRoomTypesRoutes);
app.use("/api/admin/amenities", adminAmenitiesRoutes);
app.use("/api/amenities", amenitiesRoutes);

// 404 for unmatched API routes (must come after all /api/* routers above).
app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));

// ---------------------------------------------------------------------------
// Serve the built frontend (public site + Admin Portal, one React app) so
// the whole product lives on a single domain: "/" is the public site,
// "/admin" is the Admin Portal — both handled client-side by React Router.
// The build output lives at ../../frontend/dist (run `npm run build` from
// backend/, which builds the frontend as part of its own build step).
// ---------------------------------------------------------------------------
const FRONTEND_DIST = path.join(__dirname, "..", "..", "frontend", "dist");
if (fs.existsSync(FRONTEND_DIST)) {
  app.use(express.static(FRONTEND_DIST));
  app.get("*", (req, res) => {
    res.sendFile(path.join(FRONTEND_DIST, "index.html"));
  });
} else {
  console.warn(
    `Frontend build not found at ${FRONTEND_DIST} — run "npm run build" (or "npm run build" ` +
      `from the repo's frontend/ folder) before starting the server in production. ` +
      `API routes will still work; "/" and "/admin" will 404 until the build exists.`
  );
}

// Central error handler
app.use((err, req, res, next) => {
  console.error(err);
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message || "Image upload failed" });
  }
  res.status(err.status || 500).json({ error: err.message || "Internal server error" });
});

initSocket(server, ALLOWED_ORIGINS);
startLockExpiryJob();

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`KooraKotta listening on port ${PORT}`);
});

module.exports = { app, server };
