const express = require("express");
const prisma = require("../lib/prisma");
const { authenticate, requireRole } = require("../middleware/auth");
const { emitRoomUpdate, emitBookingEvent } = require("../lib/socket");
const { upload } = require("../middleware/upload");
const { getDefaultPriceForRoomType } = require("../lib/roomTypePricing");
const { sortRoomsByRoomNumber } = require("../lib/sortRooms");

const router = express.Router();
router.use(authenticate, requireRole("ADMIN"));

// ---- Room management ----

// Resolves either a roomTypeId (preferred, from the Admin Panel's Room Type
// dropdown) or a raw roomType label (from the legacy in-frontend admin form)
// into a consistent { roomTypeId, roomType } pair. A label with no matching
// RoomType record yet gets one created on the fly (upsert), so every room —
// created from either admin surface — ends up properly linked, which is
// what lets the Edit Room dropdown always pre-select correctly afterwards.
async function resolveRoomType({ roomTypeId, roomType }) {
  if (roomTypeId) {
    const rt = await prisma.roomType.findUnique({ where: { id: roomTypeId } });
    if (!rt) {
      const err = new Error("Selected room type does not exist");
      err.status = 400;
      throw err;
    }
    return { roomTypeId: rt.id, roomType: rt.name };
  }
  if (roomType && roomType.trim()) {
    const rt = await prisma.roomType.upsert({
      where: { name: roomType.trim() },
      update: {},
      create: { name: roomType.trim(), isActive: true },
    });
    return { roomTypeId: rt.id, roomType: rt.name };
  }
  return {};
}

// Enforces the fixed default price for the five built-in room types,
// regardless of what price value a client sends. Custom room types (not in
// the default pricing map) fall back to the submitted/existing price.
function resolvePrice(roomTypeName, submittedPrice) {
  const fixed = getDefaultPriceForRoomType(roomTypeName);
  if (fixed != null) return fixed;
  return submittedPrice != null ? Number(submittedPrice) : undefined;
}

// GET /api/admin/rooms - paginated, searchable, filterable list for the admin panel
router.get("/rooms", async (req, res) => {
  const {
    page = 1,
    pageSize = 10,
    search,
    status,
    roomTypeId,
    // Rooms are shown in ascending room-number order by default throughout
    // the app (Admin Panel, room-type filtering, and the front-end portal).
    sortBy = "roomNumber",
    sortOrder = "asc",
  } = req.query;

  const where = {};
  if (status && ["AVAILABLE", "UNAVAILABLE"].includes(status)) where.status = status;
  if (roomTypeId) where.roomTypeId = roomTypeId;
  if (search && search.trim()) {
    const s = search.trim();
    where.OR = [
      { roomNumber: { contains: s, mode: "insensitive" } },
      { roomType: { contains: s, mode: "insensitive" } },
      { description: { contains: s, mode: "insensitive" } },
    ];
  }

  const SORTABLE = { createdAt: "createdAt", roomNumber: "roomNumber", price: "price", capacity: "capacity" };
  const orderField = SORTABLE[sortBy] || "roomNumber";
  const orderDir = sortOrder === "asc" ? "asc" : "desc";

  const pageNum = Math.max(1, Number(page) || 1);
  const size = Math.min(100, Math.max(1, Number(pageSize) || 10));

  let total;
  let rooms;

  if (orderField === "roomNumber") {
    // roomNumber is a string column, so a DB-level orderBy is only a
    // lexicographic sort and breaks ascending numeric order once room
    // numbers have different digit lengths (e.g. "10" before "2"). Fetch
    // every matching room, sort numerically in-memory, then paginate the
    // already-correctly-ordered list.
    const allMatching = await prisma.room.findMany({
      where,
      include: { roomTypeRef: true },
    });
    const sorted = sortRoomsByRoomNumber(allMatching);
    if (orderDir === "desc") sorted.reverse();
    total = sorted.length;
    rooms = sorted.slice((pageNum - 1) * size, (pageNum - 1) * size + size);
  } else {
    [total, rooms] = await Promise.all([
      prisma.room.count({ where }),
      prisma.room.findMany({
        where,
        include: { roomTypeRef: true },
        orderBy: { [orderField]: orderDir },
        skip: (pageNum - 1) * size,
        take: size,
      }),
    ]);
  }

  res.json({
    data: rooms,
    pagination: { page: pageNum, pageSize: size, total, totalPages: Math.max(1, Math.ceil(total / size)) },
  });
});

// GET /api/admin/rooms/:id - detail
router.get("/rooms/:id", async (req, res) => {
  const room = await prisma.room.findUnique({
    where: { id: req.params.id },
    include: { roomTypeRef: true },
  });
  if (!room) return res.status(404).json({ error: "Room not found" });
  res.json({ room });
});

// POST /api/admin/rooms/images - upload one or more room images, returns their URLs.
// Images are uploaded first (independent of create/update) so the admin can
// preview/reorder/remove them in the form before saving the room itself.
router.post("/rooms/images", upload.array("images", 10), (req, res) => {
  const files = req.files || [];
  if (files.length === 0) {
    return res.status(400).json({ error: "No images were uploaded" });
  }
  const base = `${req.protocol}://${req.get("host")}`;
  const urls = files.map((f) => `${base}/uploads/rooms/${f.filename}`);
  res.status(201).json({ urls });
});

router.post("/rooms", async (req, res) => {
  const { roomNumber, roomType, roomTypeId, floor, capacity, price, description, images, amenities } = req.body;
  if (!roomNumber || (!roomType && !roomTypeId) || floor == null || !capacity) {
    return res.status(400).json({ error: "Missing required room fields" });
  }
  try {
    const typeData = await resolveRoomType({ roomTypeId, roomType });
    const finalTypeName = typeData.roomType || roomType;
    const finalPrice = resolvePrice(finalTypeName, price);
    if (finalPrice == null || finalPrice <= 0) {
      return res.status(400).json({ error: "Price is required for custom room types" });
    }

    const room = await prisma.room.create({
      data: {
        roomNumber,
        roomType: finalTypeName,
        ...(typeData.roomTypeId && { roomTypeId: typeData.roomTypeId }),
        floor: Number(floor),
        capacity: Number(capacity),
        price: finalPrice,
        description: description || "",
        images: Array.isArray(images) ? images : [],
        amenities: Array.isArray(amenities) ? amenities : [],
      },
    });
    emitRoomUpdate(room);
    res.status(201).json({ room });
  } catch (err) {
    if (err.code === "P2002") {
      return res.status(409).json({ error: "A room with this room number already exists" });
    }
    if (err.status) return res.status(err.status).json({ error: err.message });
    res.status(500).json({ error: "Failed to create room" });
  }
});

router.put("/rooms/:id", async (req, res) => {
  const { roomType, roomTypeId, floor, capacity, price, description, images, amenities, roomNumber } = req.body;
  try {
    const existing = await prisma.room.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: "Room not found" });

    const typeData = await resolveRoomType({ roomTypeId, roomType });
    const finalTypeName = typeData.roomType || existing.roomType;
    const finalPrice = resolvePrice(finalTypeName, price != null ? price : existing.price.toString());

    const room = await prisma.room.update({
      where: { id: req.params.id },
      data: {
        ...(roomNumber && { roomNumber }),
        ...(typeData.roomType && { roomType: typeData.roomType, roomTypeId: typeData.roomTypeId }),
        ...(floor != null && { floor: Number(floor) }),
        ...(capacity != null && { capacity: Number(capacity) }),
        ...(finalPrice != null && { price: finalPrice }),
        ...(description != null && { description }),
        ...(images && { images }),
        ...(amenities && { amenities }),
        version: { increment: 1 },
      },
    });
    emitRoomUpdate(room);
    res.json({ room });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    if (err.code === "P2002") {
      return res.status(409).json({ error: "A room with this room number already exists" });
    }
    res.status(404).json({ error: "Room not found" });
  }
});

router.delete("/rooms/:id", async (req, res) => {
  try {
    await prisma.room.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    res.status(404).json({ error: "Room not found" });
  }
});

// Manual status override: set a room Available or Unavailable (admin-controlled block/unblock).
// This is independent of bookings — a room booked for specific dates still
// shows AVAILABLE here; admins use this purely for maintenance/blocking.
router.post("/rooms/:id/status", async (req, res) => {
  const { status } = req.body;
  const valid = ["AVAILABLE", "UNAVAILABLE"];
  if (!valid.includes(status)) {
    return res.status(400).json({ error: "Invalid status" });
  }
  const room = await prisma.room.update({
    where: { id: req.params.id },
    data: { status, version: { increment: 1 } },
  });
  emitRoomUpdate(room);
  res.json({ room });
});

// Force-release a stuck reservation (admin override)
router.post("/bookings/:id/force-release", async (req, res) => {
  const booking = await prisma.booking.update({
    where: { id: req.params.id },
    data: { status: "CANCELLED", cancelledAt: new Date() },
  });
  emitBookingEvent("booking:cancelled", { bookingId: booking.id, roomId: booking.roomId });
  res.json({ booking });
});

// Check-in / check-out lifecycle transitions.
// These only move the booking through its lifecycle — the room's manual
// status (AVAILABLE/UNAVAILABLE) is untouched, since availability for
// guests is always determined by date-range conflicts, not a single
// room-wide flag.
router.post("/bookings/:id/check-in", async (req, res) => {
  const booking = await prisma.booking.update({
    where: { id: req.params.id },
    data: { status: "CHECKED_IN" },
  });
  res.json({ booking });
});

router.post("/bookings/:id/check-out", async (req, res) => {
  const booking = await prisma.booking.update({
    where: { id: req.params.id },
    data: { status: "CHECKED_OUT" },
  });
  res.json({ booking });
});

// ---- Data views ----

router.get("/bookings", async (req, res) => {
  const bookings = await prisma.booking.findMany({
    include: { room: true, user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  res.json({ bookings });
});

router.get("/customers", async (req, res) => {
  const customers = await prisma.user.findMany({
    where: { role: "CUSTOMER" },
    select: {
      id: true, name: true, email: true, phone: true, createdAt: true,
      _count: { select: { bookings: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  res.json({ customers });
});

router.get("/analytics", async (req, res) => {
  const now = new Date();
  const [totalRooms, statusCounts, revenueAgg, totalBookings, occupiedToday] = await Promise.all([
    prisma.room.count(),
    prisma.room.groupBy({ by: ["status"], _count: true }),
    prisma.booking.aggregate({
      _sum: { totalPrice: true },
      where: { status: { in: ["CONFIRMED", "CHECKED_IN", "CHECKED_OUT"] } },
    }),
    prisma.booking.count(),
    // Occupancy = rooms with an active booking covering *today's* date,
    // not a room-wide status flag (a room can be booked for other dates
    // and still be Available today).
    prisma.booking.findMany({
      where: {
        status: { in: ["CONFIRMED", "CHECKED_IN"] },
        checkIn: { lte: now },
        checkOut: { gt: now },
      },
      select: { roomId: true },
      distinct: ["roomId"],
    }),
  ]);

  res.json({
    totalRooms,
    statusBreakdown: statusCounts.reduce((acc, s) => ({ ...acc, [s.status]: s._count }), {}),
    occupancyRate: totalRooms ? Math.round((occupiedToday.length / totalRooms) * 100) : 0,
    totalRevenue: Number(revenueAgg._sum.totalPrice || 0),
    totalBookings,
  });
});

module.exports = router;
