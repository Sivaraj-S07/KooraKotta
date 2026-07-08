const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { body } = require("express-validator");
const prisma = require("../lib/prisma");
const { authenticate, requireRole } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { setAuthCookie } = require("../lib/authCookie");

const router = express.Router();

// Every route in this file is admin-only.
router.use(authenticate, requireRole("ADMIN"));

function signToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.role,
  createdAt: u.createdAt,
  updatedAt: u.updatedAt,
});

// GET /api/admin/profile — current admin's profile
router.get("/", async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(404).json({ error: "Admin account not found" });
  res.json({ user: publicUser(user) });
});

// PUT /api/admin/profile — update name / phone
router.put(
  "/",
  [
    body("name").optional().trim().isLength({ min: 2, max: 100 }).withMessage("Name must be 2-100 characters"),
    body("phone")
      .optional({ nullable: true, checkFalsy: true })
      .trim()
      .matches(/^[0-9+\-\s()]{7,20}$/)
      .withMessage("Please enter a valid phone number"),
  ],
  validate,
  async (req, res) => {
    const data = {};
    if (req.body.name !== undefined) data.name = req.body.name;
    if (req.body.phone !== undefined) data.phone = req.body.phone || null;

    const user = await prisma.user.update({ where: { id: req.user.id }, data });
    res.json({ user: publicUser(user) });
  }
);

// PUT /api/admin/profile/email — change email (requires current password)
router.put(
  "/email",
  [
    body("newEmail").isEmail().withMessage("A valid new email is required").normalizeEmail(),
    body("currentPassword").notEmpty().withMessage("Current password is required"),
  ],
  validate,
  async (req, res) => {
    const { newEmail, currentPassword } = req.body;

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ error: "Admin account not found" });

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) return res.status(401).json({ error: "Current password is incorrect" });

    const existing = await prisma.user.findUnique({ where: { email: newEmail.toLowerCase() } });
    if (existing && existing.id !== user.id) {
      return res.status(409).json({ error: "That email is already in use" });
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { email: newEmail.toLowerCase() },
    });

    const token = signToken(updated);
    setAuthCookie(res, token);
    res.json({ user: publicUser(updated), token });
  }
);

// PUT /api/admin/profile/password — change password (requires current password)
router.put(
  "/password",
  [
    body("currentPassword").notEmpty().withMessage("Current password is required"),
    body("newPassword")
      .isLength({ min: 8 })
      .withMessage("New password must be at least 8 characters")
      .matches(/[A-Za-z]/)
      .withMessage("New password must contain at least one letter")
      .matches(/[0-9]/)
      .withMessage("New password must contain at least one number"),
  ],
  validate,
  async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ error: "Admin account not found" });

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) return res.status(401).json({ error: "Current password is incorrect" });

    const samePassword = await bcrypt.compare(newPassword, user.passwordHash);
    if (samePassword) {
      return res.status(400).json({ error: "New password must be different from the current password" });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

    res.json({ success: true, message: "Password updated successfully" });
  }
);

module.exports = router;
