/**
 * Backfills Room.roomTypeId for rooms created before the RoomType relation
 * existed. Those rows already have a Room.roomType *string* (e.g. "Deluxe")
 * but roomTypeId is NULL, since a new nullable column on an existing table
 * doesn't get retroactively populated by `prisma db push`.
 *
 * Without this, the Admin Panel's "Edit Room" screen can't pre-select the
 * Room Type dropdown for any room created before this feature shipped — the
 * dropdown falls back to "Select Room Type" even though the room clearly has
 * a type. This script fixes that at the data layer (in addition to a
 * defensive name-match fallback in the Admin Panel itself).
 *
 * Safe to run every time the server starts:
 * - Rooms that already have a roomTypeId are left untouched.
 * - If a RoomType with the room's exact label doesn't exist yet, it's
 *   created (upsert), so no room is ever left unlinked.
 */
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const orphans = await prisma.room.findMany({
    where: { roomTypeId: null },
    select: { id: true, roomType: true },
  });

  if (orphans.length === 0) {
    console.log("[KooraKotta setup] Room Type backfill: nothing to do.");
    return;
  }

  const distinctLabels = [...new Set(orphans.map((r) => r.roomType).filter(Boolean))];
  const idByLabel = new Map();

  for (const label of distinctLabels) {
    const roomType = await prisma.roomType.upsert({
      where: { name: label },
      update: {},
      create: { name: label, isActive: true },
    });
    idByLabel.set(label, roomType.id);
  }

  let updated = 0;
  for (const room of orphans) {
    const roomTypeId = idByLabel.get(room.roomType);
    if (!roomTypeId) continue; // room.roomType was blank/null — nothing to link
    await prisma.room.update({ where: { id: room.id }, data: { roomTypeId } });
    updated++;
  }

  console.log(`[KooraKotta setup] Room Type backfill: linked ${updated} room(s) across ${distinctLabels.length} type(s).`);
}

main()
  .catch((err) => {
    console.error("[KooraKotta setup] Room Type backfill failed:", err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
