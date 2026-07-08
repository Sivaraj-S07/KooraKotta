const express = require("express");
const { body, param } = require("express-validator");
const prisma = require("../lib/prisma");
const { authenticate, requireRole } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { amenityUpload } = require("../middleware/upload");

const router = express.Router();

// Every route in this file is admin-only.
router.use(authenticate, requireRole("ADMIN"));

function serialize(a) {
  return {
    id: a.id,
    name: a.name,
    description: a.description || "",
    imageUrl: a.imageUrl || "",
    price: a.price != null ? Number(a.price) : 0,
    isActive: a.isActive,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
  };
}

// GET /api/admin/amenities - list all
router.get("/", async (req, res) => {
  const amenities = await prisma.amenity.findMany({ orderBy: { name: "asc" } });
  res.json({ amenities: amenities.map(serialize) });
});

// GET /api/admin/amenities/:id
router.get("/:id", param("id").isUUID(), validate, async (req, res) => {
  const amenity = await prisma.amenity.findUnique({ where: { id: req.params.id } });
  if (!amenity) return res.status(404).json({ error: "Amenity not found" });
  res.json({ amenity: serialize(amenity) });
});

// POST /api/admin/amenities/image - upload (or replace) a single amenity image,
// returns its URL. Uploaded independently of create/update, same pattern as
// the Rooms module's image upload, so the admin can preview it in the form
// before saving.
router.post("/image", amenityUpload.single("image"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No image was uploaded" });
  const base = `${req.protocol}://${req.get("host")}`;
  res.status(201).json({ url: `${base}/uploads/amenities/${req.file.filename}` });
});

// POST /api/admin/amenities - create
router.post(
  "/",
  [
    body("name").trim().notEmpty().withMessage("Amenity name is required"),
    body("price").optional().isFloat({ min: 0 }).withMessage("Price must be a positive number"),
  ],
  validate,
  async (req, res) => {
    const { name, description, imageUrl, price, isActive } = req.body;
    try {
      const amenity = await prisma.amenity.create({
        data: {
          name: name.trim(),
          description: description?.trim() || null,
          imageUrl: imageUrl?.trim() || null,
          price: price != null && price !== "" ? Number(price) : 0,
          isActive: isActive != null ? Boolean(isActive) : true,
        },
      });
      res.status(201).json({ amenity: serialize(amenity) });
    } catch (err) {
      if (err.code === "P2002") {
        return res.status(409).json({ error: "An amenity with this name already exists" });
      }
      throw err;
    }
  }
);

// PUT /api/admin/amenities/:id - edit
router.put(
  "/:id",
  [
    param("id").isUUID(),
    body("name").optional().trim().notEmpty(),
    body("price").optional().isFloat({ min: 0 }).withMessage("Price must be a positive number"),
  ],
  validate,
  async (req, res) => {
    const { name, description, imageUrl, price, isActive } = req.body;
    try {
      const amenity = await prisma.amenity.update({
        where: { id: req.params.id },
        data: {
          ...(name != null && { name: name.trim() }),
          ...(description !== undefined && { description: description?.trim() || null }),
          ...(imageUrl !== undefined && { imageUrl: imageUrl?.trim() || null }),
          ...(price != null && price !== "" && { price: Number(price) }),
          ...(isActive != null && { isActive: Boolean(isActive) }),
        },
      });
      res.json({ amenity: serialize(amenity) });
    } catch (err) {
      if (err.code === "P2002") {
        return res.status(409).json({ error: "An amenity with this name already exists" });
      }
      if (err.code === "P2025") {
        return res.status(404).json({ error: "Amenity not found" });
      }
      throw err;
    }
  }
);

// POST /api/admin/amenities/:id/status - activate/deactivate
router.post(
  "/:id/status",
  [param("id").isUUID(), body("isActive").isBoolean()],
  validate,
  async (req, res) => {
    try {
      const amenity = await prisma.amenity.update({
        where: { id: req.params.id },
        data: { isActive: Boolean(req.body.isActive) },
      });
      res.json({ amenity: serialize(amenity) });
    } catch (err) {
      if (err.code === "P2025") {
        return res.status(404).json({ error: "Amenity not found" });
      }
      throw err;
    }
  }
);

// DELETE /api/admin/amenities/:id
router.delete("/:id", param("id").isUUID(), validate, async (req, res) => {
  try {
    await prisma.amenity.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    if (err.code === "P2025") {
      return res.status(404).json({ error: "Amenity not found" });
    }
    throw err;
  }
});

module.exports = router;
