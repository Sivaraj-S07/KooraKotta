const express = require("express");
const prisma = require("../lib/prisma");

const router = express.Router();

// GET /api/amenities - public, active-only catalogue shown on the
// Room Details / Booking pages so guests can add them to their stay.
router.get("/", async (req, res) => {
  const amenities = await prisma.amenity.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });
  res.json({
    amenities: amenities.map((a) => ({
      id: a.id,
      name: a.name,
      description: a.description || "",
      imageUrl: a.imageUrl || "",
      price: Number(a.price),
    })),
  });
});

module.exports = router;
