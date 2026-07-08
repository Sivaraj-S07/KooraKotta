const prisma = require("../lib/prisma");
const { emitBookingEvent } = require("../lib/socket");

// Runs periodically: finds LOCKED bookings whose hold has expired and
// marks them EXPIRED, freeing their date range for other guests. The
// room's manual status (AVAILABLE/UNAVAILABLE) is never touched here —
// it's an admin-controlled flag, independent of any booking.
async function expireStaleLocks() {
  const now = new Date();

  let expired;
  try {
    expired = await prisma.booking.findMany({
      where: { status: "LOCKED", lockExpiresAt: { lt: now } },
      select: { id: true, roomId: true },
    });
  } catch (err) {
    // Table not ready yet / DB momentarily unreachable — skip this sweep silently.
    return;
  }

  for (const booking of expired) {
    try {
      await prisma.booking.update({
        where: { id: booking.id },
        data: { status: "EXPIRED" },
      });

      emitBookingEvent("booking:expired", { bookingId: booking.id, roomId: booking.roomId });
    } catch (err) {
      console.error("Failed to expire booking", booking.id, err.message);
    }
  }
}

function startLockExpiryJob(intervalMs = 30 * 1000) {
  // A simple re-entrancy guard: if one sweep is still running (e.g. the
  // database is slow to respond, as free-tier/cold-start Neon instances
  // sometimes are), skip starting a new one on the next tick instead of
  // letting sweeps pile up and compete for the same limited connection pool.
  let running = false;
  setInterval(() => {
    if (running) return;
    running = true;
    expireStaleLocks()
      .catch((err) => console.error("expireStaleLocks error:", err.message))
      .finally(() => {
        running = false;
      });
  }, intervalMs);
}

module.exports = { startLockExpiryJob, expireStaleLocks };
