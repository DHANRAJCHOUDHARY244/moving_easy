# Moving Easy — Release Notes

**Range:** `6d1d82d` → `cefbcb4`  
**Dates:** 30 Nov 2026 – 1 Dec 2026  
**Branch tip:** `main` (`cefbcb4`)  
**Scale:** ~251 files · ~+19.3k / −6.0k lines

---

## Included commits (oldest → newest)

| SHA | Date | Title |
|-----|------|-------|
| `6d1d82d` | 2026-11-30 | Refactor authentication and middleware logic for improved user session handling |
| `0142a90` | 2026-11-30 | Update TypeScript version to 5.9.3 in package.json and package-lock.json |
| `ac233ef` | 2026-11-30 | Fix formatting issue in AGENTS.md by adding a newline at the end of the file |
| `d4c888a` | 2026-11-30 | Fix GoDaddy boot: install deps when missing and avoid broken npm cache |
| `55a9f1d` | 2026-11-30 | Fix hosted preview: force production and webpack to avoid Turbopack port EACCES |
| `adeaa48` | 2026-12-01 | Add newline at the end of jsconfig.json for consistency |
| `cefbcb4` | 2026-12-01 | Enhance error handling and improve data fetching in various components |

---

## Highlights

1. **Custom JWT auth** — replaced Supabase session auth with access/refresh cookies, silent refresh, OTP verify, forgot/reset/set-password flows.
2. **MongoDB data layer** — Mongoose models + Supabase-style `getDb().from(...).select()` query shim; Supabase client/migration SQL removed from runtime path.
3. **Admin console expansion** — members, audit, jobs detail, company settings, interactive charts, pagination, carrier approval tools.
4. **Carrier & customer dashboards** — analytics charts, notifications drawer + realtime, pagination, profile completion, resubmit, job dossier UX.
5. **Realtime** — custom `server.js` + Socket.IO; notification stream API.
6. **Hosted deploy fixes** — GoDaddy/Airo boot script, writable npm cache, force production + webpack (no Turbopack port bind).
7. **www → apex** — permanent redirect + resilient home-page data fetching so marketing home does not hard-crash.

---

## 1. Authentication & sessions (`6d1d82d`)

### What we built
- JWT access + refresh tokens (`app/lib/jwt.js`, `app/lib/auth.js`)
- HttpOnly cookies: `me_access`, `me_refresh`, remember preference
- API routes under `app/api/auth/`:
  - `login`, `register`, `logout`, `refresh`
  - `forgot-password`, `verify-otp`, `reset-password`, `set-password`
  - `resend-verify`
- Client silent refresh (`SilentRefresh`, `auth-client.js`)
- Middleware role gates for `/dashboard`, `/admin`, forced password change (`middleware.js`)
- Auth UI: login, register, carrier-register, forgot/reset/set-password, verify-email
- Account flags (active / must-change-password) and refresh-token persistence in Mongo

### Why
Supabase Auth was removed from the product path; sessions are now owned by the app with clearer role redirects (customer / carrier / admin).

---

## 2. Database platform (`6d1d82d`)

### What we built
- Mongo connection (`app/lib/mongo.js`)
- Domain models under `app/models/` (profiles, jobs, quotes, bookings, carriers, notifications, wallet, audit, OTP, refresh tokens, …)
- Query builder `app/lib/db-query.js` + `getDb()` / `createClient()` shim
- Plugins: soft delete, serialize, numeric IDs, audit writes
- Service helpers: quotes, bookings, wallet, admin review
- Seed / smoke scripts: `scripts/seed-users.js`, `scripts/smoke-mongo.js`

### Removed from runtime
- `app/lib/supabase/*` clients
- Legacy `supabase/migrations/*` and apply SQL (no longer used by the app boot path)

---

## 3. Admin panel (`6d1d82d`)

- **Dashboard** with interactive Recharts (`AdminDashboardCharts`, shared `InteractiveCharts`)
- **Members** — list, filters, pagination, create member, role/status APIs, detail tabs
- **Carriers** — filters, pagination, approval/reject/remind/grant-access flows
- **Jobs** — richer list + full admin job detail page
- **Transactions** — improved listing
- **Audit log** page (clean event stream; skip noisy refresh traffic in writer)
- **Company settings** page + API
- **AdminNav** — pending carriers badge, notifications entry
- Shared admin pagination components

---

## 4. Carrier & customer product (`6d1d82d`)

### Carrier
- Dashboard analytics charts (`CarrierDashboardCharts`, `carrier-analytics.js`)
- Jobs / quotes / bookings list UX + pagination
- Quote form / job detail refinements, resubmit button
- Settings tabs (identity, photos, etc.), wallet top-up wiring
- Public carrier profile polish (mobile-friendly cards)

### Customer
- Dashboard / jobs pages updated for new auth + DB
- Job detail / quotes sections refreshed
- Get-prices wizard small fixes
- Account form + avatar upload API
- Profile completion avatar / checklist

### Shared UX
- Mobile bottom bar
- Navbar rewrite (server auth + client menu)
- Hero video assets: `public/main/moving_hero.mp4` + poster
- Notification sound asset

---

## 5. Notifications & realtime (`6d1d82d`)

- `NotificationsShell` + `NotificationProvider` + drawer UI
- APIs: list, mark-read, clear, SSE/stream
- Staff notify helpers on quote create/accept and related events
- `RealtimeProvider` + Socket.IO on custom `server.js`
- Client socket helper

---

## 6. Pagination everywhere (`6d1d82d`)

- Shared `ListPagination`, `ClientPagination`, `PaginatedItems`
- `lib/list-pagination.js` (`parseListPage`)
- Wired through admin, carrier, and customer list surfaces (default page size 10)

---

## 7. Hosting / preview reliability

### `d4c888a` — GoDaddy boot
- New `scripts/boot.js`: install missing deps, use writable npm cache, then start server
- `.npmrc` → `cache=/tmp/npm-cache`
- `package.json` `dev` / `start` go through boot; Node `>=20`

### `55a9f1d` — Turbopack EACCES fix
- Detect hosted containers (Docker / Airo / GoDaddy)
- Force `NODE_ENV=production` and **webpack** (`next build --webpack`, `server.js` `{ webpack: true }`)
- `allowedDevOrigins` for preview hosts in `next.config.mjs`

### `0142a90` — TypeScript **5.9.3** pinned  
Avoids hosted environments auto-installing TypeScript into a non-writable path.

### Formatting-only
- `ac233ef` — newline in `AGENTS.md`
- `adeaa48` — newline in `jsconfig.json`

---

## 8. www home failure & canonical domain (`cefbcb4`)

### Problem
`www.movingeasy.co.nz` home showed *“This page hit a problem”* (Server Component digests on hero / reviews / ratings). Apex `movingeasy.co.nz` worked. Auth refresh `401` when logged out is expected noise, not the crash.

### Fixes
- **301 redirect** `www.movingeasy.co.nz/*` → `https://movingeasy.co.nz/*`
- Canonical `SITE_URL` default = apex
- Try/catch around home auth + `HeroWithRating`, `RecentReviews`, `RatingBreakdown`
- Safer average-rating math (`Number.isFinite`)
- `parseSelect` fixed so nested embeds with commas (e.g. `jobs(pickup_address, delivery_address, type)`) parse correctly

---

## Commit-by-commit changelog

### `6d1d82d` — Auth / middleware / platform refactor (main feature drop)
- JWT cookies instead of Supabase auth clients
- Middleware access control by role / must-change-password
- Login/register via new auth APIs; email verify + refresh
- Mongo models + query layer; remove Supabase runtime clients
- Admin: members, audit, jobs detail, settings, charts, pagination
- Carrier/customer dashboards, notifications, realtime server
- Hero media + notification sound

### `0142a90` — Pin TypeScript `5.9.3`
- `package.json` / `package-lock.json` only

### `ac233ef` — `AGENTS.md` trailing newline

### `d4c888a` — GoDaddy boot helper
- `scripts/boot.js`, `.npmrc`, script entrypoints

### `55a9f1d` — Hosted preview webpack/production
- Boot + `server.js` hosted detection; webpack builds; `allowedDevOrigins`

### `adeaa48` — `jsconfig.json` trailing newline

### `cefbcb4` — Home resilience + www redirect
- Redirect, site URL, Suspense error handling, `parseSelect` embed fix

---

## Environment checklist (production)

Required for this release:

```env
MONGODB_URI=...          # or MONGO_URI
JWT_ACCESS_SECRET=...
JWT_REFRESH_SECRET=...
NEXT_PUBLIC_APP_URL=https://movingeasy.co.nz
```

Also keep existing Stripe / SMTP / AWS vars as already configured.

**Vercel domains:** attach both apex and `www` to the **same** project; confirm `www` 301s to apex after deploy.

**Hosted preview (GoDaddy/Airo):** use `npm start` / boot path; do not rely on Turbopack `next dev` on restricted hosts.

---

## Suggested smoke test

- [ ] `https://movingeasy.co.nz/` — hero video + services render  
- [ ] `https://www.movingeasy.co.nz/` — redirects to apex  
- [ ] Register / login / logout; silent refresh while idle  
- [ ] Forgot-password OTP → reset → login  
- [ ] Customer: create job → see quotes  
- [ ] Carrier: quote → customer accept → booking  
- [ ] Admin: members, carriers approval, audit, dashboard charts  
- [ ] Notifications appear for staff on new quote/accept  
- [ ] GoDaddy/Airo preview boots without Turbopack `EACCES` / missing `next`

---

## Notable paths

| Area | Paths |
|------|--------|
| Auth core | `app/lib/auth.js`, `app/lib/jwt.js`, `middleware.js`, `app/api/auth/*` |
| DB | `app/lib/mongo.js`, `app/lib/db.js`, `app/lib/db-query.js`, `app/models/*` |
| Admin | `app/admin/(panel)/*` |
| Charts | `app/components/analytics/*` |
| Notifications | `app/components/notifications/*`, `app/api/notifications/*` |
| Boot / server | `scripts/boot.js`, `server.js`, `.npmrc`, `next.config.mjs` |
| Canonical site | `app/lib/site.js`, `next.config.mjs` redirects |

---

*Generated from git history `6d1d82d^..cefbcb4` for Moving Easy release documentation.*
