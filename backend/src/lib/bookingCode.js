// Generates short, human-friendly, highly-unlikely-to-collide booking
// reference codes shown to guests and admins, e.g. "KK-20260703-4F9A2".
// Format: KK-YYYYMMDD-<5 random base36 chars, uppercased>.
// Uniqueness is enforced at the database level via a UNIQUE constraint on
// Booking.bookingCode; callers should retry on the rare P2002 collision.
function generateBookingCode() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, "0");
  return `KK-${datePart}-${randomPart}`;
}

module.exports = { generateBookingCode };
