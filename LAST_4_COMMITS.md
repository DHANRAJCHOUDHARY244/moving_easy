# Last 4 commits — Moving Easy

Summary of work landed on `main` from oldest → newest.

| # | SHA | Date | Title |
|---|-----|------|-------|
| 1 | `d4c888a` | 2026-11-30 | Fix GoDaddy boot: install deps when missing and avoid broken npm cache |
| 2 | `55a9f1d` | 2026-11-30 | Fix hosted preview: force production and webpack to avoid Turbopack port EACCES |
| 3 | `adeaa48` | 2026-12-01 | Add newline at the end of jsconfig.json for consistency |
| 4 | `cefbcb4` | 2026-12-01 | Enhance error handling and improve data fetching in various components |

---

## 1. `d4c888a` — GoDaddy / container boot reliability

**Problem:** Hosted previews (GoDaddy / Airo) often started without `node_modules`, hit a root-owned npm cache (`EACCES`), and failed with `MODULE_NOT_FOUND` for Next.js.

**What changed**

| File | Change |
|------|--------|
| `scripts/boot.js` | **New** boot helper: writable npm cache, install missing deps (`next`, `socket.io`, `jose`), build `.next` in production if missing, then start `server.js` |
| `.npmrc` | **New** — `cache=/tmp/npm-cache`, disable fund/audit noise |
| `package.json` | `dev` / `start` run via `scripts/boot.js`; added `engines.node >= 20` and a light `postinstall` log |

**Result:** Container cold starts can recover from missing installs instead of crashing immediately.

---

## 2. `55a9f1d` — Hosted preview: production + webpack (no Turbopack)

**Problem:** On restricted hosts, Turbopack’s CSS worker tried to bind a local port → `EACCES`. Preview also ran in “dev” mode and broke cross-origin `/_next/*` asset loads.

**What changed**

| File | Change |
|------|--------|
| `scripts/boot.js` | Detect hosted containers (Docker, Airo, GoDaddy, short hostname IDs); force `NODE_ENV=production` + `NEXT_WEBPACK=1`; build with `next build --webpack` |
| `server.js` | Same hosted detection; force production; start Next with `{ webpack: true }` so Turbopack is not used |
| `package.json` | `build` → `next build --webpack`; removed temporary `postinstall` |
| `next.config.mjs` | `allowedDevOrigins` for localhost + Airo / GoDaddy preview hosts |

**Result:** Hosted preview boots as production webpack builds and avoids Turbopack port permission failures.

---

## 3. `adeaa48` — jsconfig formatting

**What changed**

| File | Change |
|------|--------|
| `jsconfig.json` | Trailing newline for file consistency |

No functional / runtime impact.

---

## 4. `cefbcb4` — www home crash + safer data fetching

**Problem:** `https://www.movingeasy.co.nz/` showed *“This page hit a problem”* (Server Components digests on hero / reviews / ratings). Apex `https://movingeasy.co.nz/` worked. `/api/auth/refresh` 401s were unrelated (logged-out silent refresh).

**Diagnosis**

- Layout (nav/footer) rendered; three home Suspense islands that hit Mongo all failed on `www` only.
- Digests observed: `3435028174` (hero), `1610161583` (recent reviews), `2110363219` (rating breakdown).
- Nested review selects with commas inside `(...)` were also parsed incorrectly by `parseSelect`.

**What changed**

| File | Change |
|------|--------|
| `next.config.mjs` | Permanent redirect: `www.movingeasy.co.nz/*` → `https://movingeasy.co.nz/*` |
| `app/lib/site.js` | Canonical `SITE_URL` default → `https://movingeasy.co.nz` (apex) |
| `app/page.js` | Try/catch around home auth + `HeroWithRating`; safer avg rating (`Number` / `Number.isFinite`) |
| `app/components/main/RecentReviews.jsx` | Try/catch; tighter select string |
| `app/components/main/RatingBreakdown.jsx` | Try/catch; finite avg guard |
| `app/lib/db-query.js` | `parseSelect` respects parentheses so embeds like `jobs(pickup_address, delivery_address, type)` parse correctly |

**Result:** Visitors on `www` are sent to the working apex host; home page no longer hard-crashes if a reviews DB call fails; review embeds hydrate correctly.

---

## Files touched across these 4 commits

```
.npmrc
jsconfig.json
next.config.mjs
package.json
scripts/boot.js
server.js
app/page.js
app/lib/site.js
app/lib/db-query.js
app/components/main/RecentReviews.jsx
app/components/main/RatingBreakdown.jsx
```

---

## Follow-ups (ops, not in these commits)

1. In **Vercel → Domains**, keep `www` and apex on the **same** project with `MONGODB_URI` / `MONGO_URI` set.
2. Prefer sharing the site as **`https://movingeasy.co.nz`** (canonical).
3. After deploy, confirm `www` returns **301** to apex and the home hero loads.
