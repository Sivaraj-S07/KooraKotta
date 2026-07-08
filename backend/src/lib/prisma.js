const { PrismaClient } = require("@prisma/client");

// Reuse a single instance across the app (and across hot reloads in dev)
const prisma =
  global.__koorakottaPrisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV === "development") {
  global.__koorakottaPrisma = prisma;
}

module.exports = prisma;
