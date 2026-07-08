const express = require("express");
const prisma = require("../lib/prisma");
const { sortRoomsByRoomNumber } = require("../lib/sortRooms");

const router = express.Router();

const ACTIVE_BOOKING_STATUSES = ["LOCKED", "CONFIRMED", "CHECKED_IN"];

// GET /api/rooms - list + filter
router.get("/", async (req, res) => {
  const { type, minPrice, maxPrice, capacity, status } = req.query;

  const where = {};
  if (type) where.roomType = type;
  if (status) where.status = status;
  if (capacity) where.capacity = { gte: Number(capacity) };
  if (minPrice || maxPrice) {
    where.price = {};
    if (minPrice) where.price.gte = Number(minPrice);
    if (maxPrice) where.price.lte = Number(maxPrice);
  }

  const rooms = await prisma.room.findMany({
    where,
    // DB-level orderBy is a lexicographic hint only (roomNumber is a
    // string column); sortRoomsByRoomNumber below guarantees true
    // ascending numeric order regardless of digit-length differences.
    orderBy: { roomNumber: "asc" },
  });

  res.json({ rooms: sortRoomsByRoomNumber(rooms) });
});

// GET /api/rooms/:id - detail
router.get("/:id", async (req, res) => {
  const room = await prisma.room.findUnique({ where: { id: req.params.id } });
  if (!room) return res.status(404).json({ error: "Room not found" });
  res.json({ room });
});

// GET /api/rooms/:id/calendar - date ranges that are unavailable
router.get("/:id/calendar", async (req, res) => {
  const room = await prisma.room.findUnique({ where: { id: req.params.id } });
  if (!room) return res.status(404).json({ error: "Room not found" });

  // Purge-expired-locks safety: only count bookings that are still active
  const now = new Date();
  const bookings = await prisma.booking.findMany({
    where: {
      roomId: room.id,
      OR: [
        { status: "CONFIRMED" },
        { status: "CHECKED_IN" },
        { status: "LOCKED", lockExpiresAt: { gt: now } },
      ],
    },
    select: { checkIn: true, checkOut: true, status: true },
    orderBy: { checkIn: "asc" },
  });

  const maintenance =
    room.status === "UNAVAILABLE" ? [{ from: null, to: null, type: room.status }] : [];

  res.json({
    roomStatus: room.status,
    unavailableRanges: bookings.map((b) => ({
      checkIn: b.checkIn,
      checkOut: b.checkOut,
      type: b.status === "LOCKED" ? "RESERVED" : "CONFIRMED",
    })),
    maintenance,
  });
});

module.exports = router;
