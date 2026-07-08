/**
 * Runs automatically before the server starts (see the "start"/"dev" scripts
 * in package.json, which call `npm run setup` first). Makes the project work
 * out of the box: generate the Prisma client, sync the schema to the
 * database, and seed demo data — no extra commands needed beyond
 * `npm install` followed by `npm start`.
 *
 * Deliberately NOT wired to "postinstall" — `npm install` should only
 * install dependencies. Database setup happens at start time instead, so
 * the DB is always in sync with the schema the moment the server runs.
 *
 * Safe to run multiple times: `prisma db push` only applies schema diffs
 * (no-op if the DB already matches), and prisma/seed.js uses upsert() so
 * re-seeding never creates duplicates or errors.
 */
const { execSync } = require("child_process");
const path = require("path");

const cwd = path.join(__dirname, "..");

function run(label, cmd, extraEnv = {}) {
  console.log(`\n[KooraKotta setup] ${label}...`);
  try {
    // Capture output (instead of stdio: "inherit") so that on failure we
    // actually have the real error text to classify below. We still print
    // everything the child process produced so nothing is hidden from the
    // person running this.
    const output = execSync(cmd, {
      cwd,
      encoding: "utf8",
      stdio: ["inherit", "pipe", "pipe"],
      env: { ...process.env, ...extraEnv },
    });
    if (output) process.stdout.write(output);
  } catch (err) {
    // Surface the child's real stdout/stderr and re-throw an error whose
    // .message actually contains that text, so the catch-all diagnosis in
    // main() can correctly tell a network/engine-download failure apart
    // from a real database connectivity failure.
    const combined = [err.stdout, err.stderr, err.message].filter(Boolean).join("\n");
    if (err.stdout) process.stdout.write(err.stdout);
    if (err.stderr) process.stderr.write(err.stderr);
    throw new Error(combined || String(err));
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Neon (and most serverless Postgres providers) suspend idle databases and
// need a few seconds to "wake up" on the first connection after a period of
// inactivity. A single immediate attempt often fails with P1001 even though
// the DATABASE_URL is perfectly valid. Retrying a few times with a short
// delay resolves this automatically instead of requiring the person to
// manually re-run `npm start`.
async function runWithRetry(label, cmd, { attempts = 5, delayMs = 4000 } = {}) {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      run(attempt === 1 ? label : `${label} (retry ${attempt - 1}/${attempts - 1})`, cmd);
      return;
    } catch (err) {
      if (attempt === attempts) throw err;
      console.warn(
        `\n[KooraKotta setup] Database not reachable yet (this is normal for a cold/free-tier database ` +
          `waking up). Retrying in ${delayMs / 1000}s...\n`
      );
      await sleep(delayMs);
    }
  }
}

function hasDatabaseUrl() {
  require("dotenv").config({ path: path.join(cwd, ".env") });
  return Boolean(process.env.DATABASE_URL);
}

// Tracked so the final catch-all below can give an accurate, step-specific
// diagnosis instead of always assuming the database/DATABASE_URL is at
// fault — `prisma generate` fails for a completely different reason
// (can't download engine binaries) than the later DB steps do.
let currentStep = "";

async function main() {
  if (!hasDatabaseUrl()) {
    console.warn(
      "\n[KooraKotta setup] No DATABASE_URL found in backend/.env — skipping database setup.\n" +
        "Add your Neon connection string to backend/.env, then run `npm install` again.\n"
    );
    process.exit(0);
  }

  currentStep = "generate";
  // PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING guards against environments where
  // Prisma can download the engine binary itself but the separate checksum
  // verification request is blocked (e.g. returns 403 Forbidden) by a
  // firewall/proxy — this used to be a hard failure even when the actual
  // engine download succeeded.
  run("Generating Prisma client", "npx prisma generate", {
    PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING: "1",
  });

  currentStep = "database";
  await runWithRetry(
    "Fixing legacy room status data",
    "npx prisma db execute --file prisma/fix-legacy-booked-status.sql --schema prisma/schema.prisma"
  );
  await runWithRetry("Syncing database schema", "npx prisma db push --accept-data-loss --skip-generate");
  await runWithRetry("Seeding database", "node prisma/seed.js");
  await runWithRetry("Linking existing rooms to their Room Type", "node scripts/backfill-room-type-ids.js");
  await runWithRetry("Applying fixed room-type pricing", "node scripts/sync-fixed-room-pricing.js");

  console.log("\n[KooraKotta setup] Done. Database is ready — starting the API...\n");
}

main().catch((err) => {
  const message = String(err?.message || err || "");
  const looksLikeEngineDownloadFailure =
    currentStep === "generate" &&
    /ENOTFOUND|ETIMEDOUT|ECONNREFUSED|binaries\.prisma\.sh|EAI_AGAIN|403 Forbidden|checksum/i.test(message);

  console.error("\n[KooraKotta setup] Automated setup failed.");

  if (looksLikeEngineDownloadFailure) {
    console.error(
      "\nThis failed at `prisma generate`, BEFORE any database was contacted — Prisma couldn't " +
        "download its engine binaries from binaries.prisma.sh. This is a local network/DNS problem, " +
        "not an issue with your DATABASE_URL or Neon project. Things to try:\n" +
        "  1. Check DNS resolution: run `nslookup binaries.prisma.sh` in PowerShell. If that fails,\n" +
        "     your network/router DNS is blocking it — try a phone hotspot to confirm.\n" +
        "  2. If you're on a college/office/campus network, corporate firewalls commonly block\n" +
        "     unfamiliar CDN domains like this one — try a different network or a VPN.\n" +
        "  3. Temporarily disable antivirus/VPN software that intercepts HTTPS traffic, then retry.\n" +
        "  4. If your network requires a proxy, set HTTPS_PROXY / HTTP_PROXY env vars before running\n" +
        "     `npm start` again.\n" +
        "  5. As a last resort, Prisma supports downloading engines from a mirror via the\n" +
        "     PRISMA_ENGINES_MIRROR environment variable — see https://www.prisma.io/docs for details.\n"
    );
  } else {
    console.error(
      "Most likely cause: backend/.env has an invalid DATABASE_URL, the Neon database has been " +
        "deleted/paused beyond auto-wake, or outbound port 5432 is blocked on this network. " +
        "Verify the connection string at https://console.neon.tech, then run `npm start` again.\n"
    );
  }

  process.exit(1);
});
