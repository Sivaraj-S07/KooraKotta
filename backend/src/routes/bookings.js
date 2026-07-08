const express = require("express");
const prisma = require("../lib/prisma");
const { authenticate, requireRole } = require("../middleware/auth");
const { emitRoomUpdate, emitBookingEvent } = require("../lib/socket");
const { generateBookingCode } = require("../lib/bookingCode");
const { renderInvoicePdf } = require("../lib/invoice");

const router = express.Router();

const ACTIVE_BOOKING_STATUSES = ["LOCKED", "CONFIRMED", "CHECKED_IN"];
const LOCK_MINUTES = Number(process.env.BOOKING_LOCK_MINUTES || 15);

function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && aEnd > bStart;
}

// Resolves an array of amenity IDs sent by the guest into a priced
// snapshot + total. Prices always come from the database (never trusted
// from the client), and unknown/inactive amenity IDs are silently dropped
// so a stale/tampered cart can never inflate or fake the total.
async function resolveSelectedAmenities(tx, amenityIds) {
  const ids = Array.isArray(amenityIds) ? [...new Set(amenityIds.filter(Boolean))] : [];
  if (ids.length === 0) return { snapshot: [], total: 0 };

  const amenities = await tx.amenity.findMany({ where: { id: { in: ids }, isActive: true } });
  const snapshot = amenities.map((a) => ({ id: a.id, name: a.name, price: Number(a.price) }));
  const total = snapshot.reduce((sum, a) => sum + a.price, 0);
  return { snapshot, total };
}

// Creates a Booking row with a guaranteed-unique bookingCode. Collisions are
// astronomically unlikely (5 random base36 chars per day) but we retry a
// couple of times against the DB's UNIQUE constraint just in case.
async function createBookingWithCode(tx, data, attempts = 5) {
  for (let i = 0; i < attempts; i++) {
    try {
      return await tx.booking.create({ data: { ...data, bookingCode: generateBookingCode() } });
    } catch (err) {
      if (err.code === "P2002" && i < attempts - 1) continue;
      throw err;
    }
  }
}

// POST /api/bookings/public
// Guest booking — no account/login required. Collects name, mobile, dates,
// guest count and optional special requests, validates them, and creates a
// confirmed booking directly. Still runs inside a transaction with a
// row-level lock on the Room so it can never double-book a room, same
// safety guarantee as the authenticated /lock flow below.
router.post("/public", async (req, res) => {
  const { roomId, fullName, mobile, checkIn, checkOut, guests, specialRequests, selectedAmenities } = req.body;

  if (!roomId || !fullName || !mobile || !checkIn || !checkOut || !guests) {
    return res.status(400).json({
      error: "Full name, mobile number, check-in, check-out, and number of guests are required.",
    });
  }

  const trimmedName = String(fullName).trim();
  const trimmedMobile = String(mobile).trim();

  if (trimmedName.length < 2) {
    return res.status(400).json({ error: "Please enter a valid full name." });
  }
  // Mobile number must be exactly 10 digits, numeric only — no spaces,
  // dashes, parentheses, or country-code prefixes. Mirrors the frontend's
  // input sanitization/validation so a request can never reach the DB with
  // anything else, even if the client-side check is bypassed.
  if (!/^[0-9]{10}$/.test(trimmedMobile)) {
    return res.status(400).json({ error: "Please enter a valid 10-digit mobile number." });
  }

  const guestCount = Number(guests);
  if (!Number.isInteger(guestCount) || guestCount < 1) {
    return res.status(400).json({ error: "Number of guests must be at least 1." });
  }

  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);
  if (isNaN(checkInDate) || isNaN(checkOutDate) || checkInDate >= checkOutDate) {
    return res.status(400).json({ error: "Invalid check-in / check-out dates." });
  }
  if (checkInDate < new Date(new Date().toDateString())) {
    return res.status(400).json({ error: "Check-in date cannot be in the past." });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const rooms = await tx.$queryRawUnsafe(`SELECT * FROM "Room" WHERE id = $1 FOR UPDATE`, roomId);
      const room = rooms[0];
      if (!room) {
        const err = new Error("Room not found");
        err.status = 404;
        throw err;
      }
      if (room.status === "UNAVAILABLE") {
        const err = new Error("This room is currently unavailable and cannot be booked.");
        err.status = 409;
        throw err;
      }
      if (guestCount > room.capacity) {
        const err = new Error(`This room sleeps up to ${room.capacity} guests.`);
        err.status = 400;
        throw err;
      }

      await tx.booking.updateMany({
        where: { roomId, status: "LOCKED", lockExpiresAt: { lt: new Date() } },
        data: { status: "EXPIRED" },
      });

      const conflicting = await tx.booking.findMany({
        where: { roomId, status: { in: ACTIVE_BOOKING_STATUSES } },
        select: { checkIn: true, checkOut: true },
      });
      const hasConflict = conflicting.some((b) => overlaps(checkInDate, checkOutDate, b.checkIn, b.checkOut));
      if (hasConflict) {
        const err = new Error("Sorry, this room is already booked for the selected dates.");
        err.status = 409;
        throw err;
      }

      const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));
      const roomTotal = Number(room.price) * nights;
      const { snapshot: amenitiesSnapshot, total: amenitiesTotal } = await resolveSelectedAmenities(
        tx,
        selectedAmenities
      );
      const totalPrice = roomTotal + amenitiesTotal;

      const booking = await createBookingWithCode(tx, {
        roomId,
        guestName: trimmedName,
        guestMobile: trimmedMobile,
        guestCount,
        specialRequests: specialRequests ? String(specialRequests).trim().slice(0, 500) : null,
        checkIn: checkInDate,
        checkOut: checkOutDate,
        selectedAmenities: amenitiesSnapshot,
        amenitiesTotal,
        totalPrice,
        status: "CONFIRMED",
        confirmedAt: new Date(),
      });

      // NOTE: the room's `status` field is a manual admin-controlled
      // AVAILABLE/UNAVAILABLE toggle (e.g. for maintenance) — it is
      // intentionally NOT flipped here. A confirmed booking only locks its
      // own check-in/check-out date range (enforced above via the
      // overlap check); the room keeps showing as Available for every
      // other date range.
      return { booking };
    }, { isolationLevel: "Serializable" });

    emitBookingEvent("booking:confirmed", { bookingId: result.booking.id, roomId });

    res.status(201).json({ booking: result.booking });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || "Failed to create booking." });
  }
});

// POST /api/bookings/lock
// Places a temporary hold on a room for a date range. This is the critical
// section: everything runs inside a single DB transaction with a row-level
// lock on the Room row (SELECT ... FOR UPDATE) so two customers racing to
// book the same room/date-range can never both succeed.
router.post("/lock", authenticate, requireRole("CUSTOMER", "ADMIN"), async (req, res) => {
  const { roomId, checkIn, checkOut } = req.body;

  if (!roomId || !checkIn || !checkOut) {
    return res.status(400).json({ error: "roomId, checkIn and checkOut are required" });
  }

  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);

  if (isNaN(checkInDate) || isNaN(checkOutDate) || checkInDate >= checkOutDate) {
    return res.status(400).json({ error: "Invalid date range" });
  }
  if (checkInDate < new Date(new Date().toDateString())) {
    return res.status(400).json({ error: "Check-in date cannot be in the past" });
  }

  try {
    const booking = await prisma.$transaction(async (tx) => {
      // Row-level lock on the room to serialize concurrent booking attempts
      const rooms = await tx.$queryRawUnsafe(
        `SELECT * FROM "Room" WHERE id = $1 FOR UPDATE`,
        roomId
      );
      const room = rooms[0];
      if (!room) {
        const err = new Error("Room not found");
        err.status = 404;
        throw err;
      }
      if (room.status === "UNAVAILABLE") {
        const err = new Error("Room is currently unavailable and cannot be booked");
        err.status = 409;
        throw err;
      }

      // Purge any expired locks for this room first so they don't block us
      await tx.booking.updateMany({
        where: { roomId, status: "LOCKED", lockExpiresAt: { lt: new Date() } },
        data: { status: "EXPIRED" },
      });

      // Check for any overlapping active booking (still-locked, confirmed, or checked-in)
      const conflicting = await tx.booking.findMany({
        where: {
          roomId,
          status: { in: ACTIVE_BOOKING_STATUSES },
        },
        select: { checkIn: true, checkOut: true, status: true },
      });

      const hasConflict = conflicting.some((b) =>
        overlaps(checkInDate, checkOutDate, b.checkIn, b.checkOut)
      );

      if (hasConflict) {
        const err = new Error(
          "This room is currently being reserved by another customer for the selected dates."
        );
        err.status = 409;
        throw err;
      }

      const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));
      const totalPrice = Number(room.price) * nights;
      const lockExpiresAt = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);

      const newBooking = await createBookingWithCode(tx, {
        roomId,
        userId: req.user.id,
        checkIn: checkInDate,
        checkOut: checkOutDate,
        totalPrice,
        status: "LOCKED",
        lockExpiresAt,
      });

      // The room's manual status (AVAILABLE/UNAVAILABLE) is left untouched —
      // only this specific date range is now reserved via the LOCKED
      // booking row above. The room keeps showing as Available for every
      // other date range; bump `version` so any stale optimistic clients
      // know something about this room changed.
      const updatedRoom = await tx.room.update({
        where: { id: roomId },
        data: { version: { increment: 1 } },
      });

      return { newBooking, updatedRoom };
    }, { isolationLevel: "Serializable" });

    emitRoomUpdate(booking.updatedRoom);
    emitBookingEvent("booking:locked", {
      bookingId: booking.newBooking.id,
      roomId,
      lockExpiresAt: booking.newBooking.lockExpiresAt,
    });

    res.status(201).json({ booking: booking.newBooking });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || "Failed to lock room" });
  }
});

// POST /api/bookings/:id/confirm
// Simulates successful payment: LOCKED -> CONFIRMED. The room's status is
// untouched — only this booking's date range is confirmed as locked.
router.post("/:id/confirm", authenticate, async (req, res) => {
  try {
    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({ where: { id: req.params.id } });
      if (!booking) {
        const err = new Error("Booking not found");
        err.status = 404;
        throw err;
      }
      if (booking.userId !== req.user.id && req.user.role !== "ADMIN") {
        const err = new Error("Not authorized to confirm this booking");
        err.status = 403;
        throw err;
      }
      if (booking.status !== "LOCKED") {
        const err = new Error(`Booking is ${booking.status.toLowerCase()}, cannot confirm`);
        err.status = 409;
        throw err;
      }
      if (booking.lockExpiresAt && booking.lockExpiresAt < new Date()) {
        await tx.booking.update({ where: { id: booking.id }, data: { status: "EXPIRED" } });
        const err = new Error("Reservation hold has expired. Please book again.");
        err.status = 410;
        throw err;
      }

      const confirmed = await tx.booking.update({
        where: { id: booking.id },
        data: { status: "CONFIRMED", confirmedAt: new Date() },
      });

      // Room status is a manual admin toggle and is not affected by
      // booking confirmation — only this booking's date range is locked.
      return { confirmed };
    });

    emitBookingEvent("booking:confirmed", { bookingId: result.confirmed.id, roomId: result.confirmed.roomId });

    res.json({ booking: result.confirmed });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || "Failed to confirm booking" });
  }
});

// POST /api/bookings/:id/cancel
router.post("/:id/cancel", authenticate, async (req, res) => {
  try {
    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({ where: { id: req.params.id } });
      if (!booking) {
        const err = new Error("Booking not found");
        err.status = 404;
        throw err;
      }
      if (booking.userId !== req.user.id && req.user.role !== "ADMIN") {
        const err = new Error("Not authorized to cancel this booking");
        err.status = 403;
        throw err;
      }
      if (!["LOCKED", "CONFIRMED"].includes(booking.status)) {
        const err = new Error(`Booking is already ${booking.status.toLowerCase()}`);
        err.status = 409;
        throw err;
      }

      // Cancellation policy: confirmed bookings must be cancelled at least
      // 24 hours before check-in (admins can override).
      if (booking.status === "CONFIRMED" && req.user.role !== "ADMIN") {
        const hoursUntilCheckIn = (booking.checkIn - new Date()) / (1000 * 60 * 60);
        if (hoursUntilCheckIn < 24) {
          const err = new Error("Confirmed bookings can only be cancelled at least 24 hours before check-in");
          err.status = 409;
          throw err;
        }
      }

      const cancelled = await tx.booking.update({
        where: { id: booking.id },
        data: { status: "CANCELLED", cancelledAt: new Date() },
      });

      // Room status is a manual admin toggle, untouched by booking
      // lifecycle — cancelling simply frees this date range for others.
      return { cancelled };
    });

    emitBookingEvent("booking:cancelled", { bookingId: result.cancelled.id, roomId: result.cancelled.roomId });

    res.json({ booking: result.cancelled });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || "Failed to cancel booking" });
  }
});

// GET /api/bookings/track-by-mobile?mobile=...
// Guest self-service lookup: find every booking placed with a given mobile
// number, so guests can look up their full booking history without ever
// needing to remember or type a Booking ID. guestMobile is stored as a
// validated 10-digit numeric string (see the booking-creation route below),
// so an exact, indexable match is fast and returns no false positives.
router.get("/track-by-mobile", async (req, res) => {
  const { mobile } = req.query;
  const digits = String(mobile || "").replace(/\D/g, "");
  if (!/^[0-9]{10}$/.test(digits)) {
    return res.status(400).json({ error: "Please enter a valid 10-digit mobile number." });
  }

  const bookings = await prisma.booking.findMany({
    where: { guestMobile: digits },
    include: { room: true },
    orderBy: { createdAt: "desc" },
  });

  if (bookings.length === 0) {
    return res.status(404).json({ error: "No booking found for that mobile number." });
  }

  res.json({ bookings });
});

// GET /api/bookings/track/:code?mobile=...
// Guest self-service lookup: find a booking by its public Booking ID
// (bookingCode) plus the mobile number used at booking time, so guests
// without an account can revisit their booking details and re-download
// their invoice anytime.
router.get("/track/:code", async (req, res) => {
  const { mobile } = req.query;
  if (!mobile) {
    return res.status(400).json({ error: "Mobile number is required to look up a booking." });
  }
  const booking = await prisma.booking.findUnique({
    where: { bookingCode: String(req.params.code).trim().toUpperCase() },
    include: { room: true },
  });
  const normalize = (s) => String(s || "").replace(/\D/g, "");
  if (!booking || normalize(booking.guestMobile) !== normalize(mobile)) {
    return res.status(404).json({ error: "No booking found with that Booking ID and mobile number." });
  }
  res.json({ booking });
});

// GET /api/bookings/mine
router.get("/mine", authenticate, async (req, res) => {
  const bookings = await prisma.booking.findMany({
    where: { userId: req.user.id },
    include: { room: true },
    orderBy: { createdAt: "desc" },
  });
  res.json({ bookings });
});

// GET /api/bookings/:id
// Fetch a single booking (with room details) by its internal id. Used by the
// booking confirmation page to re-hydrate details (e.g. after a refresh)
// and to power the invoice download link. No auth required — bookings are
// guest-friendly and the id is an unguessable UUID.
router.get("/:id", async (req, res) => {
  const booking = await prisma.booking.findUnique({
    where: { id: req.params.id },
    include: { room: true },
  });
  if (!booking) return res.status(404).json({ error: "Booking not found" });
  res.json({ booking });
});

// GET /api/bookings/:id/invoice
// Streams a downloadable PDF invoice/receipt for the booking.
router.get("/:id/invoice", async (req, res) => {
  const booking = await prisma.booking.findUnique({
    where: { id: req.params.id },
    include: { room: true, user: true },
  });
  if (!booking) return res.status(404).json({ error: "Booking not found" });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="KooraKotta-Invoice-${booking.bookingCode}.pdf"`);

  try {
    renderInvoicePdf(booking).pipe(res);
  } catch (err) {
    if (!res.headersSent) {
      res.status(500).json({ error: "Failed to generate invoice" });
    }
  }
});

module.exports = router;
