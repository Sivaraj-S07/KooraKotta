-- One-time compatibility fix for databases created before "BOOKED" was
-- removed from the RoomStatus enum.
--
-- Postgres refuses to drop an enum value while any row still references it
-- ("invalid input value for enum ... BOOKED"), so `prisma db push` cannot
-- alter the enum until every existing "BOOKED" row is moved to a value that
-- still exists. This script does exactly that, and only that.
--
-- Safe to run on any database, any number of times:
--   - If the "Room" table doesn't exist yet (brand-new database), it does nothing.
--   - If the RoomStatus enum doesn't have a "BOOKED" value (already migrated,
--     or a fresh checkout of the new schema), it does nothing.
--   - Otherwise, it moves every room currently marked "BOOKED" to
--     "AVAILABLE" — matching the new behavior where a room's status is a
--     manual admin toggle, independent of individual bookings/date ranges.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'Room')
     AND EXISTS (
       SELECT 1 FROM pg_type t
       JOIN pg_enum e ON t.oid = e.enumtypid
       WHERE t.typname = 'RoomStatus' AND e.enumlabel = 'BOOKED'
     )
  THEN
    UPDATE "Room" SET status = 'AVAILABLE' WHERE status::text = 'BOOKED';
  END IF;
END $$;
