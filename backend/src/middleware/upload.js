const fs = require("fs");
const path = require("path");
const multer = require("multer");

// All uploaded room images live under backend/uploads/rooms, served statically
// (see index.js) at /uploads/rooms/<filename>. Kept outside src/ so it's easy
// to gitignore / mount as a persistent volume in production.
const UPLOAD_DIR = path.join(__dirname, "..", "..", "uploads", "rooms");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, UPLOAD_DIR);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, unique);
  },
});

function fileFilter(req, file, cb) {
  if (!ALLOWED_MIME.has(file.mimetype)) {
    const err = new Error("Only JPG, PNG, WEBP, GIF, or AVIF images are allowed");
    err.status = 400;
    return cb(err);
  }
  cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 8 * 1024 * 1024, files: 10 }, // 8MB per image, up to 10 at once
});

// Amenity images live under their own uploads/amenities directory (same
// static-serve setup as rooms, see index.js), kept separate so the two
// media libraries never collide and can be managed/cleaned independently.
const AMENITY_UPLOAD_DIR = path.join(__dirname, "..", "..", "uploads", "amenities");
fs.mkdirSync(AMENITY_UPLOAD_DIR, { recursive: true });

const amenityStorage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, AMENITY_UPLOAD_DIR);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, unique);
  },
});

const amenityUpload = multer({
  storage: amenityStorage,
  fileFilter,
  limits: { fileSize: 8 * 1024 * 1024, files: 1 }, // one image per amenity
});

module.exports = { upload, UPLOAD_DIR, amenityUpload, AMENITY_UPLOAD_DIR };
