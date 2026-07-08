# KooraKotta — Hotel Room Booking & Management System

Full-stack hotel booking platform: React frontend (public site **and** Admin
Portal in one app), Node.js/Express backend, PostgreSQL (Neon) via Prisma,
real-time updates via Socket.IO.

**Single app, single domain.** There is one frontend and one backend. The
backend serves the built frontend directly, so in production everything —
the public site, the Admin Portal, and the API — lives on one domain:

- `https://yourdomain.com/` → public site (rooms, booking, track booking, etc.)
- `https://yourdomain.com/admin` → Admin Login (redirects to the dashboard if
  you're already signed in as an admin)
- `https://yourdomain.com/api/...` → the REST API

**No customer account is required to book.** Guests browse rooms and book
directly with just their name, mobile number, dates, and guest count — no
email, no sign-up. A separate authenticated Admin Portal exists for hotel
staff to manage rooms, room types, amenities, and bookings.

## ⚠️ Read this first

This is a substantial, working full-stack application with the hard parts —
transactional booking locks, race-condition prevention, real-time sync, RBAC
— implemented for real. It is **not** a toy demo. That said, an "enterprise,
zero-error, zero-bug" system of this scope genuinely needs to be run, tested
against your real traffic patterns, and hardened (load testing, monitoring,
backups, CI/CD) before production use.

**Security:** your Neon connection string is already filled into
`backend/.env`. That file is git-ignored, but rotate the password in the
Neon console if this string was ever shared anywhere outside this project.

## Project structure

```
koorakotta/
├── render.yaml         Render Blueprint — one service, builds + serves everything
├── .gitignore
├── backend/            Express API + Prisma + Socket.IO + serves the built frontend
│   ├── prisma/
│   │   ├── schema.prisma   Data model (Users, Rooms, RoomTypes, Amenities, Bookings)
│   │   └── seed.js         Seeds demo rooms + the admin account
│   ├── src/
│   │   ├── routes/          auth, rooms, bookings, admin/*, amenities
│   │   ├── middleware/      JWT auth (httpOnly cookie) + role guard
│   │   ├── lib/              Prisma client, Socket.IO helpers, auth-cookie helper
│   │   ├── jobs/              Background job to expire stale locks
│   │   └── index.js           App entrypoint — API routes + serves frontend/dist
│   ├── .env                   Already configured with your Neon DB
│   └── package.json           `npm run build` also builds the frontend
└── frontend/            React (Vite) app — public site AND Admin Portal
    ├── src/
    │   ├── App.jsx            Top-level router: "/admin/*" → AdminApp, "/*" → PublicApp
    │   ├── PublicApp.jsx      Public site: Navbar + all customer-facing pages + footer
    │   ├── admin/             The whole Admin Portal, mounted at "/admin"
    │   │   ├── AdminApp.jsx       Admin router (Login, Dashboard, Bookings, Room Types,
    │   │   │                      Amenities, Rooms, Profile) — all behind AdminProtectedRoute
    │   │   ├── pages/
    │   │   ├── components/       Sidebar, Topbar, AdminLayout, StatCard, Pagination…
    │   │   └── context/          ToastContext (admin-only toast notifications)
    │   ├── pages/             Home, Rooms, RoomDetail, BookingPage, TrackBooking…
    │   ├── components/        Navbar, ThemeToggle (shared by public site + admin), RoomCard…
    │   ├── context/           AuthContext (shared login/session) + Socket.IO + Theme
    │   └── styles/
    │       ├── index.css, home-premium.css   Public site design system
    │       └── admin.css                     Admin Portal design system — every
    │                                          selector is scoped under ".admin-scope"
    │                                          so it can never clash with the public
    │                                          site's styles (see admin/AdminApp.jsx)
    ├── public/favicon.png, robots.txt   (robots.txt disallows /admin from indexing)
    └── package.json
```

## How admin auth works

- Login (`POST /api/auth/login`) verifies the admin's credentials and sets a
  **secure, httpOnly cookie** named `token` containing a signed JWT
  (`role: ADMIN`). JavaScript can never read this cookie — it's automatically
  sent by the browser on every request to the API, which is what makes it
  resistant to XSS token theft.
- Visiting `/admin` while logged out shows the Admin Login screen. Visiting
  any other admin route (`/admin/dashboard`, `/admin/bookings`, …) while
  logged out — or logged in as a non-admin — redirects straight back to
  `/admin` (`AdminProtectedRoute` in `frontend/src/admin/components/`).
- Every `/api/admin/*` route is additionally protected server-side by
  `authenticate` + `requireRole("ADMIN")` (`backend/src/middleware/auth.js`),
  so the API itself refuses non-admin requests even if someone bypasses the
  frontend entirely.
- `POST /api/auth/logout` clears the cookie. `GET /api/auth/me` re-validates
  the session on every page load/refresh.

## How the core mechanics work

**Guest booking flow.** Clicking "Book Now" takes visitors straight to a
booking form — full name, mobile number, check-in/check-out, guest count,
optional amenities, and special requests. No account or email is required.
On submit, the backend opens a database transaction, takes a row-level lock
on the room (`SELECT ... FOR UPDATE`), checks for any overlapping active
booking, and only then creates a `CONFIRMED` booking — so two guests racing
to book the same room/dates can never both succeed. The room flips to
`BOOKED` immediately and every connected browser sees it live via Socket.IO.

**Real-time sync.** Every status-changing action (booking, cancel,
check-in/out, admin override) emits a `room:update` Socket.IO event. The
frontend's `SocketContext` merges these into the room list/detail view live.

**Room status lifecycle.** Every room has exactly one of three statuses:
`AVAILABLE`, `BOOKED`, or `UNAVAILABLE` (permanently disabled by an admin).

**Booking IDs & invoices.** Every booking gets a unique Booking ID (e.g.
`KK-20260703-4F9A2`), shown on the confirmation page, the admin dashboard,
and a downloadable PDF invoice. Guests can look up a past booking via
**Track Booking** using their Booking ID + mobile number.

## Setup (two commands, one app each)

### 1. Backend

```powershell
cd backend
npm install
npm start
```

`npm start` runs the automated database setup first (Prisma generate,
schema sync, seed) then starts the API on http://localhost:5000.
`backend/.env` is already filled in with your Neon connection string.

### 2. Frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The public site is at `/`, the Admin Portal at
`/admin`.

### Demo admin account (created by the seed script)

| Role  | Email                 | Password    |
|-------|------------------------|-------------|
| Admin | admin@koorakotta.com   | Admin@12345 |

Staff can log in from the "Staff Login" link in the site footer, or by going
directly to `/admin`. **Change this password (or delete the account) before
any real deployment.**

## Environment variables

See `backend/.env.example` and `frontend/.env.example` for the full list.
Key ones:

- `DATABASE_URL` — Neon PostgreSQL connection string
- `JWT_SECRET` — signing key for the auth cookie's JWT (rotate for production)
- `JWT_EXPIRES_IN` — cookie/token lifetime (default `7d`)
- `BOOKING_LOCK_MINUTES` — hold duration (default 15)
- `CLIENT_URL` / `CORS_ORIGINS` — only needed for local dev (separate Vite
  port) or if you ever run the frontend on a different origin than the
  backend; not needed in a normal single-domain production deploy
- `VITE_API_URL` / `VITE_SOCKET_URL` — same story: only needed in local dev.
  In production the frontend defaults to same-origin `/api` and same-origin
  sockets, which is correct once the backend is serving the built frontend

## Deployment (single service, single domain)

This project deploys as **one** web service: the backend builds the frontend
as part of its own build step, then serves it directly, so the public site,
`/admin`, and the API are all on one domain with no CORS to configure.

### 1. Push to GitHub

Commit this project (`.gitignore` already excludes `node_modules/`, `dist/`,
and `.env`) and push it to a GitHub repo.

### 2. Deploy with the included Blueprint (recommended)

This repo includes a `render.yaml` at the project root. In the Render
dashboard, choose **New → Blueprint**, point it at your repo, and Render will
create the single web service automatically:

- **Root Directory:** `backend`
- **Build Command:** `npm install && npm run build` (installs backend deps,
  then installs and builds the frontend into `frontend/dist`)
- **Start Command:** `npm start` (runs Prisma setup, then starts the server,
  which serves `frontend/dist` for every non-`/api` route)
- **Health Check:** `/api/health`

Set `DATABASE_URL` (and let Render auto-generate `JWT_SECRET`) in the
service's Environment tab, then deploy. Once live, `/` is the public site and
`/admin` is the Admin Login — no separate frontend deploy, no second
service, no CORS configuration needed.

### Manual (any Node host)

1. **Root Directory:** `backend`
2. **Build Command:** `npm install && npm run build`
3. **Start Command:** `npm start`
4. **Health Check Path:** `/api/health`
5. Set `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `BOOKING_LOCK_MINUTES`,
   and `NODE_ENV=production`.

### Split deployment (frontend on Vercel, backend on Render — two domains)

You don't have to use the single-service setup above. If you'd rather deploy
the frontend and backend separately (e.g. frontend on Vercel, backend on
Render), that still works — a few settings change because the two are now on
different domains, which affects the auth cookie and CORS:

**Backend (Render):**
1. **Root Directory:** `backend` · **Build Command:** `npm install` (no need
   to build the frontend here) · **Start Command:** `npm start`
2. Env vars: the usual `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`,
   `BOOKING_LOCK_MINUTES`, `NODE_ENV=production`, plus:
   - `COOKIE_SAMESITE=none` — **required**. The admin login cookie is now
     cross-site (Vercel domain → Render domain), and browsers silently drop
     `SameSite=Lax`/unset cookies on cross-site requests. Without this,
     login will appear to succeed but every admin route will bounce straight
     back to `/admin` (the exact symptom of a 404-free but "not working"
     `/admin`).
   - `CLIENT_URL` — set to your exact deployed Vercel URL (e.g.
     `https://koorakotta.vercel.app`), no trailing slash. This is what CORS
     checks against.

**Frontend (Vercel):**
1. **Root Directory:** `frontend`. `vercel.json` in this folder rewrites all
   paths to `index.html` so `/admin` and other deep links work on direct
   load/refresh instead of 404ing.
2. Env vars: `VITE_API_URL=https://<your-render-backend>.onrender.com/api`
   and `VITE_SOCKET_URL=https://<your-render-backend>.onrender.com`. Without
   these, the deployed frontend defaults to same-origin `/api`, which on
   Vercel doesn't exist — every API call fails and the login form (and the
   rest of the site) won't work at all.

After setting these, redeploy both services so the new env vars take effect.

### Deployment troubleshooting

- **`/admin` 404s on direct load or refresh (split deployment)** — the
  frontend's Vercel project is missing (or ignoring) `vercel.json`'s
  rewrite. Confirm the file exists at `frontend/vercel.json` and that
  Vercel's Root Directory is set to `frontend`, then redeploy.
- **`/admin` loads but login just bounces back to the login page (split
  deployment)** — almost always `COOKIE_SAMESITE` isn't set to `none` on the
  Render backend, or `CLIENT_URL` doesn't exactly match the Vercel URL. Both
  must be set for the cross-site auth cookie to be accepted.
- **Login form submits but nothing happens / network errors in the console
  (split deployment)** — `VITE_API_URL` isn't set on Vercel (or points at
  the wrong backend), so every API call — including login — is failing.

- **`/` or `/admin` 404s in production** — the frontend wasn't built. Run
  `npm run build` from `backend/` (which builds `frontend/dist`) before
  `npm start`, or check the build logs for a failed `npm install`/`vite build`
  step in `frontend/`.
- **Admin login succeeds but immediately bounces back to `/admin`** — the
  auth cookie isn't being set/sent. Confirm `NODE_ENV=production` (so the
  cookie is marked `Secure`) and that you're accessing the site over HTTPS —
  browsers refuse `Secure` cookies over plain HTTP.
- **Render build/start fails at the Prisma step** — double-check
  `DATABASE_URL` is correct and the Neon database isn't paused; Render will
  retry on the next deploy, and Neon free-tier databases auto-wake on the
  first connection attempt.
- **Real-time room status updates don't appear** — open the browser console
  for Socket.IO connection errors; in production it connects to the same
  origin the page was loaded from automatically.
- **Local dev vs. production mismatch** — `.env` files are git-ignored on
  purpose; set real values directly in your host's dashboard rather than
  committing them.

## Tech stack

React 18 (Vite) · React Router · Axios · Socket.IO client — Node.js ·
Express · Prisma · PostgreSQL (Neon) · Socket.IO · JWT (httpOnly cookie) ·
bcrypt
