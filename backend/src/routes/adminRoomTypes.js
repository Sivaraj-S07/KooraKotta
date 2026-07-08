const express = require("express");
const { body, param } = require("express-validator");
const prisma = require("../lib/prisma");
const { authenticate, requireRole } = require("../middleware/auth");
const { validate } = require("../middleware/validate");

const router = express.Router();

// Every route in this file is admin-only.
router.use(authenticate, requireRole("ADMIN"));

function serialize(rt) {
  return {
    id: rt.id,
    name: rt.name,
    description: rt.description || "",
    isActive: rt.isActive,
    roomCount: rt._count ? rt._count.rooms : undefined,
    createdAt: rt.createdAt,
    updatedAt: rt.updatedAt,
  };
}

// GET /api/admin/room-types - list all (with how many rooms use each type)
router.get("/", async (req, res) => {
  const roomTypes = await prisma.roomType.findMany({
    include: { _count: { select: { rooms: true } } },
    orderBy: { name: "asc" },
  });
  res.json({ roomTypes: roomTypes.map(serialize) });
});

// GET /api/admin/room-types/:id
router.get("/:id", param("id").isUUID(), validate, async (req, res) => {
  const roomType = await prisma.roomType.findUnique({
    where: { id: req.params.id },
    include: { _count: { select: { rooms: true } } },
  });
  if (!roomType) return res.status(404).json({ error: "Room type not found" });
  res.json({ roomType: serialize(roomType) });
});

// POST /api/admin/room-types - create
router.post(
  "/",
  [body("name").trim().notEmpty().withMessage("Name is required")],
  validate,
  async (req, res) => {
    const { name, description, isActive } = req.body;
    try {
      const roomType = await prisma.roomType.create({
        data: {
          name: name.trim(),
          description: description?.trim() || null,
          isActive: isActive != null ? Boolean(isActive) : true,
        },
      });
      res.status(201).json({ roomType: serialize({ ...roomType, _count: { rooms: 0 } }) });
    } catch (err) {
      if (err.code === "P2002") {
        return res.status(409).json({ error: "A room type with this name already exists" });
      }
      throw err;
    }
  }
);

// PUT /api/admin/room-types/:id - edit
router.put(
  "/:id",
  [param("id").isUUID(), body("name").optional().trim().notEmpty()],
  validate,
  async (req, res) => {
    const { name, description, isActive } = req.body;
    try {
      const roomType = await prisma.roomType.update({
        where: { id: req.params.id },
        data: {
          ...(name != null && { name: name.trim() }),
          ...(description !== undefined && { description: description?.trim() || null }),
          ...(isActive != null && { isActive: Boolean(isActive) }),
        },
      });

      // Keep the denormalized Room.roomType label in sync for every linked room.
      if (name != null) {
        await prisma.room.updateMany({
          where: { roomTypeId: roomType.id },
          data: { roomType: roomType.name },
        });
      }

      const withCount = await prisma.roomType.findUnique({
        where: { id: roomType.id },
        include: { _count: { select: { rooms: true } } },
      });
      res.json({ roomType: serialize(withCount) });
    } catch (err) {
      if (err.code === "P2002") {
        return res.status(409).json({ error: "A room type with this name already exists" });
      }
      if (err.code === "P2025") {
        return res.status(404).json({ error: "Room type not found" });
      }
      throw err;
    }
  }
);

// POST /api/admin/room-types/:id/status - activate/deactivate
router.post(
  "/:id/status",
  [param("id").isUUID(), body("isActive").isBoolean()],
  validate,
  async (req, res) => {
    try {
      const roomType = await prisma.roomType.update({
        where: { id: req.params.id },
        data: { isActive: Boolean(req.body.isActive) },
        include: { _count: { select: { rooms: true } } },
      });
      res.json({ roomType: serialize(roomType) });
    } catch (err) {
      if (err.code === "P2025") {
        return res.status(404).json({ error: "Room type not found" });
      }
      throw err;
    }
  }
);

// DELETE /api/admin/room-types/:id - blocked if rooms still reference it
router.delete("/:id", param("id").isUUID(), validate, async (req, res) => {
  const inUse = await prisma.room.count({ where: { roomTypeId: req.params.id } });
  if (inUse > 0) {
    return res.status(409).json({
      error: `Cannot delete: ${inUse} room(s) are still assigned to this room type. Reassign or delete those rooms first.`,
    });
  }
  try {
    await prisma.roomType.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    if (err.code === "P2025") {
      return res.status(404).json({ error: "Room type not found" });
    }
    throw err;
  }
});

module.exports = router;
