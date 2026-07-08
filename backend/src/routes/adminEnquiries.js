const express = require("express");
const { body, query, param } = require("express-validator");
const prisma = require("../lib/prisma");
const { authenticate, requireRole } = require("../middleware/auth");
const { validate } = require("../middleware/validate");

const router = express.Router();

// Every route in this file is admin-only.
router.use(authenticate, requireRole("ADMIN"));

const BOOKING_STATUSES = ["LOCKED", "CONFIRMED", "CHECKED_IN", "CHECKED_OUT", "CANCELLED", "EXPIRED"];
const SORTABLE_FIELDS = {
  createdAt: "createdAt",
  checkIn: "checkIn",
  checkOut: "checkOut",
  guestName: "guestName",
  totalPrice: "totalPrice",
  status: "status",
};

function serializeBooking(b) {
  return {
    id: b.id,
    bookingCode: b.bookingCode,
    fullName: b.guestName || b.user?.name || "—",
    email: b.user?.email || null,
    mobile: b.guestMobile || b.user?.phone || null,
    destination: b.room ? `${b.room.roomType} · Room ${b.room.roomNumber}` : "—",
    tripDetails: b.room ? `${b.room.roomType} (Floor ${b.room.floor}, sleeps ${b.room.capacity})` : "—",
    travelDate: b.checkIn,
    checkIn: b.checkIn,
    checkOut: b.checkOut,
    numberOfPeople: b.guestCount ?? null,
    budget: b.totalPrice != null ? Number(b.totalPrice) : null,
    specialRequests: b.specialRequests || "",
    status: b.status,
    submittedAt: b.createdAt,
    updatedAt: b.updatedAt,
    confirmedAt: b.confirmedAt,
    cancelledAt: b.cancelledAt,
    roomId: b.roomId,
    roomNumber: b.room?.roomNumber || null,
    userId: b.userId,
  };
}

function buildWhere({ search, status, dateFrom, dateTo }) {
  const where = {};
  if (status && BOOKING_STATUSES.includes(status)) {
    where.status = status;
  }
  if (dateFrom || dateTo) {
    where.createdAt = {};
    if (dateFrom) where.createdAt.gte = new Date(dateFrom);
    if (dateTo) where.createdAt.lte = new Date(dateTo);
  }
  if (search && search.trim()) {
    const s = search.trim();
    where.OR = [
      { guestName: { contains: s, mode: "insensitive" } },
      { guestMobile: { contains: s, mode: "insensitive" } },
      { specialRequests: { contains: s, mode: "insensitive" } },
      { room: { is: { roomNumber: { contains: s, mode: "insensitive" } } } },
      { room: { is: { roomType: { contains: s, mode: "insensitive" } } } },
      { user: { is: { name: { contains: s, mode: "insensitive" } } } },
      { user: { is: { email: { contains: s, mode: "insensitive" } } } },
    ];
  }
  return where;
}

// GET /api/admin/enquiries — paginated, searchable, filterable, sortable list
router.get(
  "/",
  [
    query("page").optional().isInt({ min: 1 }).toInt(),
    query("pageSize").optional().isInt({ min: 1, max: 200 }).toInt(),
    query("sortBy").optional().isIn(Object.keys(SORTABLE_FIELDS)),
    query("sortOrder").optional().isIn(["asc", "desc"]),
    query("status").optional().isIn(BOOKING_STATUSES),
  ],
  validate,
  async (req, res) => {
    const page = req.query.page || 1;
    const pageSize = req.query.pageSize || 10;
    const sortBy = SORTABLE_FIELDS[req.query.sortBy] || "createdAt";
    const sortOrder = req.query.sortOrder === "asc" ? "asc" : "desc";

    const where = buildWhere(req.query);

    const [total, bookings] = await Promise.all([
      prisma.booking.count({ where }),
      prisma.booking.findMany({
        where,
        include: { room: true, user: { select: { id: true, name: true, email: true, phone: true } } },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    res.json({
      data: bookings.map(serializeBooking),
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    });
  }
);

// GET /api/admin/enquiries/stats — dashboard overview stats
router.get("/stats", async (req, res) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    totalEnquiries,
    todayEnquiries,
    totalRooms,
    activeEnquiries,
    cancelledEnquiries,
    recent,
    revenueAgg,
  ] = await Promise.all([
    prisma.booking.count(),
    prisma.booking.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.room.count(),
    prisma.booking.count({ where: { status: { in: ["LOCKED", "CONFIRMED", "CHECKED_IN"] } } }),
    prisma.booking.count({ where: { status: "CANCELLED" } }),
    prisma.booking.findMany({
      include: { room: true, user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.booking.aggregate({
      _sum: { totalPrice: true },
      where: { status: { in: ["CONFIRMED", "CHECKED_IN", "CHECKED_OUT"] } },
    }),
  ]);

  // Simple 7-day trend of enquiries for a chart
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);
  const recentBookings = await prisma.booking.findMany({
    where: { createdAt: { gte: sevenDaysAgo } },
    select: { createdAt: true },
  });
  const trend = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(sevenDaysAgo);
    d.setDate(d.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const count = recentBookings.filter((b) => b.createdAt.toISOString().slice(0, 10) === key).length;
    return { date: key, count };
  });

  res.json({
    totalEnquiries,
    todayEnquiries,
    totalTrips: totalRooms,
    activeEnquiries,
    cancelledEnquiries,
    totalRevenue: Number(revenueAgg._sum.totalPrice || 0),
    recentActivities: recent.map(serializeBooking),
    trend,
  });
});

// GET /api/admin/enquiries/export — export CSV or XLSX (respects same filters as list)
router.get(
  "/export",
  [query("format").optional().isIn(["csv", "xlsx"])],
  validate,
  async (req, res) => {
    const format = req.query.format || "csv";
    const where = buildWhere(req.query);

    const bookings = await prisma.booking.findMany({
      where,
      include: { room: true, user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 5000,
    });

    const rows = bookings.map(serializeBooking);
    const columns = [
      "id", "fullName", "email", "mobile", "destination", "tripDetails",
      "checkIn", "checkOut", "numberOfPeople", "budget", "specialRequests",
      "status", "submittedAt",
    ];

    if (format === "xlsx") {
      const XLSX = require("xlsx");
      const worksheet = XLSX.utils.json_to_sheet(
        rows.map((r) => {
          const o = {};
          columns.forEach((c) => (o[c] = r[c] ?? ""));
          return o;
        }),
        { header: columns }
      );
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Enquiries");
      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="enquiries-${Date.now()}.xlsx"`);
      return res.send(buffer);
    }

    // CSV (manual, dependency-free, with proper escaping)
    const escapeCsv = (val) => {
      if (val === null || val === undefined) return "";
      const s = String(val);
      if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };
    const csvLines = [columns.join(",")];
    rows.forEach((r) => {
      csvLines.push(columns.map((c) => escapeCsv(r[c])).join(","));
    });
    const csv = csvLines.join("\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="enquiries-${Date.now()}.csv"`);
    res.send(csv);
  }
);

// GET /api/admin/enquiries/:id — full detail
router.get("/:id", [param("id").isUUID()], validate, async (req, res) => {
  const booking = await prisma.booking.findUnique({
    where: { id: req.params.id },
    include: { room: true, user: { select: { id: true, name: true, email: true, phone: true } } },
  });
  if (!booking) return res.status(404).json({ error: "Enquiry not found" });
  res.json({ enquiry: serializeBooking(booking) });
});

// PUT /api/admin/enquiries/:id — edit
router.put(
  "/:id",
  [
    param("id").isUUID(),
    body("fullName").optional().trim().isLength({ min: 2, max: 150 }),
    body("mobile").optional().trim().matches(/^[0-9+\-\s()]{7,20}$/),
    body("numberOfPeople").optional().isInt({ min: 1 }),
    body("specialRequests").optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 500 }),
    body("status").optional().isIn(BOOKING_STATUSES),
    body("checkIn").optional().isISO8601(),
    body("checkOut").optional().isISO8601(),
  ],
  validate,
  async (req, res) => {
    const existing = await prisma.booking.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: "Enquiry not found" });

    const data = {};
    if (req.body.fullName !== undefined) data.guestName = req.body.fullName;
    if (req.body.mobile !== undefined) data.guestMobile = req.body.mobile;
    if (req.body.numberOfPeople !== undefined) data.guestCount = Number(req.body.numberOfPeople);
    if (req.body.specialRequests !== undefined) data.specialRequests = req.body.specialRequests || null;
    if (req.body.status !== undefined) data.status = req.body.status;
    if (req.body.checkIn !== undefined) data.checkIn = new Date(req.body.checkIn);
    if (req.body.checkOut !== undefined) data.checkOut = new Date(req.body.checkOut);

    if (data.checkIn && data.checkOut && data.checkIn >= data.checkOut) {
      return res.status(400).json({ error: "Check-in date must be before check-out date" });
    }

    const updated = await prisma.booking.update({
      where: { id: req.params.id },
      data,
      include: { room: true, user: { select: { id: true, name: true, email: true, phone: true } } },
    });

    res.json({ enquiry: serializeBooking(updated) });
  }
);

// DELETE /api/admin/enquiries/:id
router.delete("/:id", [param("id").isUUID()], validate, async (req, res) => {
  const existing = await prisma.booking.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: "Enquiry not found" });

  await prisma.booking.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: "Enquiry deleted successfully" });
});

module.exports = router;
