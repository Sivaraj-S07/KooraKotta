/**
 * Enforces the fixed default price (see src/lib/roomTypePricing.js) on every
 * existing room whose type is one of the five built-in room types. This
 * covers rooms that were created/seeded before the fixed-pricing rule
 * existed (e.g. Family Room used to default to ₹2200; it must now always be
 * ₹1200). Custom room types are left untouched — their price stays
 * whatever the admin set.
 *
 * Safe to run every time the server starts: rooms already at the correct
 * price are simply skipped (no-op update avoided by comparing values).
 */
const { PrismaClient } = require("@prisma/client");
const { DEFAULT_ROOM_TYPE_PRICING } = require("../src/lib/roomTypePricing");

const prisma = new PrismaClient();

async function main() {
  let updated = 0;

  for (const [typeName, fixedPrice] of Object.entries(DEFAULT_ROOM_TYPE_PRICING)) {
    const rooms = await prisma.room.findMany({
      where: { roomType: typeName },
      select: { id: true, price: true },
    });

    for (const room of rooms) {
      const currentPrice = Number(room.price);
      if (currentPrice === fixedPrice) continue;
      await prisma.room.update({ where: { id: room.id }, data: { price: fixedPrice } });
      updated++;
    }
  }

  if (updated === 0) {
    console.log("[KooraKotta setup] Fixed room pricing: all rooms already correct.");
  } else {
    console.log(`[KooraKotta setup] Fixed room pricing: corrected ${updated} room(s).`);
  }
}

main()
  .catch((err) => {
    console.error("[KooraKotta setup] Fixed room pricing sync failed:", err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
