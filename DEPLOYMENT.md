# Deployment Guide — sdg.acu.edu.ng

Target platform: **Hostinger Business Hosting** (Node.js application + PostgreSQL) behind **Cloudflare** DNS/WAF.

> **Important independence rule:** only create/manage the **`sdg.acu.edu.ng`** subdomain. Do **not** modify the main `acu.edu.ng` website, its DNS records or its database.

---

## 0. Confirm Hostinger capabilities first

Before deploying, verify in **hPanel** that your plan provides:

1. **Node.js application support** (Node 20+ recommended) in hPanel → Website → Advanced → Node.js.
2. **PostgreSQL databases** in hPanel → Databases → PostgreSQL (note host, port, database name, user and password).

Business Hosting plans vary by region/promotion. If Node.js application hosting or PostgreSQL is **not** available on your plan, deploy the same repository on a Hostinger VPS or another Node-capable host — the application itself has no Hostinger-specific dependencies. Do not deploy secrets or the database into the main ACU website's space.

---

## 1. Cloudflare DNS & edge configuration

Do this in the Cloudflare zone for `acu.edu.ng`, adding **only** records for the `sdg` subdomain:

| Type | Name | Content | Proxy |
| --- | --- | --- | --- |
| A (or CNAME) | `sdg` | Hostinger server IP (or Hostinger-provided target) | Proxied (orange cloud) |

Edge settings (zone-level or via rules scoped to `sdg.acu.edu.ng`):
- **SSL/TLS mode:** Full (strict). Install a valid certificate on Hostinger (Let's Encrypt / AutoSSL) so the origin also speaks HTTPS.
- **Always Use HTTPS:** On (redirects http → https).
- **Automatic HTTPS Rewrites:** On.
- **HSTS:** enable after verifying HTTPS works (the app also sends HSTS in production).
- **WAF:** enable Cloudflare Managed Rules; add a rate-limiting rule for `POST /api/auth/login` (e.g. 10 requests / minute per IP) as an extra layer in front of the app's own limiter.
- **Bot Fight Mode / Bot Management:** optional; the contact and newsletter forms include a honeypot.
- **Cache rules:** cache only static assets (`/assets/*`, `/media/*`). **Bypass cache** for `/api/*`, `/admin/*`, `/uploads/*` (uploads may be cached by the app's own headers) and HTML. The app already sets immutable caching for hashed `/assets/*` and 7-day caching for `/media/*`.
- Do not enable "Under Attack" mode unless needed; rate limiting is already applied in-app.

Keep the main `acu.edu.ng` DNS records untouched.

---

## 2. Production environment variables

Create `server/.env` on the server (or set the same keys in Hostinger's Node.js environment panel). **Never commit real secrets.**

```dotenv
NODE_ENV=production
PORT=4000
PUBLIC_URL=https://sdg.acu.edu.ng
CLIENT_ORIGIN=https://sdg.acu.edu.ng

# PostgreSQL connection supplied by Hostinger (replace with real values)
DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public

# Generate a long random secret: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
SESSION_SECRET=<64+ random characters>
SESSION_COOKIE_NAME=acu_sdg_session
SESSION_TTL_HOURS=12
CSRF_COOKIE_NAME=acu_sdg_csrf

# Persistent uploads directory (must be writable; ideally outside the deploy directory so redeploys don't erase files)
UPLOAD_DIR=/home/<hostinger-user>/acu-sdg-storage/uploads
MAX_IMAGE_MB=5
MAX_PDF_MB=15

# Only needed the first time you run the seed script
SEED_SUPER_ADMIN_EMAIL=admin@acu.edu.ng
SEED_SUPER_ADMIN_PASSWORD=<strong password>
SEED_ADMIN_EMAIL=administrator@acu.edu.ng
SEED_ADMIN_PASSWORD=<strong password>
SEED_EDITOR_EMAIL=editor@acu.edu.ng
SEED_EDITOR_PASSWORD=<strong password>
SEED_COORDINATOR_EMAIL=coordinator@acu.edu.ng
SEED_COORDINATOR_PASSWORD=<strong password>

GA_MEASUREMENT_ID=
```

Notes:
- In production the session cookie is `Secure` + `SameSite=Lax` + `HttpOnly`; HTTPS must be active.
- `PUBLIC_URL` is used in `robots.txt`/sitemap fallbacks; the canonical site URL can also be edited in **Admin → Site settings → SEO**.
- Google Analytics can be configured in **Admin → Site settings → Analytics** (no code change; CSP already allows GA4).

---

## 3. Database setup

1. In Hostinger hPanel, create a PostgreSQL database and user; copy the connection details into `DATABASE_URL`.
2. From the project root on the server (or locally against the remote `DATABASE_URL` if reachable over TLS):

```bash
npm ci --include=dev
npx prisma migrate deploy --schema server/prisma/schema.prisma
```

3. Seed once (creates the 17 SDGs, site settings, demo accounts and clearly-flagged demonstration content):

```bash
npm run db:seed -w server
```

4. Immediately sign in at `/admin`, change all demo passwords (or delete/replace the demo accounts via **Users**), enable MFA for administrators, and update official contact details in **Site settings → Contact**.

> Demonstration content policy: seeded projects, publications, news, events, partnerships, galleries and statistics are marked `isDemo: true` and show a “Sample content” badge. Verify and replace them with official university information (uncheck “Mark as demonstration content” when verified).

---

## 4. Build and run

```bash
# Install (dev dependencies are needed for the build step)
npm ci --include=dev

# Build server (TypeScript → server/dist) and client (Vite → client/dist)
npm run build

# Start the production server (serves API + SPA + /uploads on one origin)
npm run start          # or: node server/dist/index.js
```

Hostinger Node.js application settings (hPanel → Node.js):
- **Application root:** the repository root (where root `package.json` lives)
- **Startup file / command:** `server/dist/index.js` or `npm run start`
- **Node version:** 20 or newer
- **Environment:** production variables from section 2
- **Port:** the port Hostinger expects the app to listen on (set `PORT` accordingly; Cloudflare proxies to the host's HTTPS endpoint)

The Express server serves:
- `/api/*` REST API
- `/uploads/*` uploaded media
- `/robots.txt` and `/sitemap.xml` (generated from the database)
- the built React SPA from `client/dist` with SPA fallback (e.g. `/goals/...`, `/admin/...`)

Make sure `client/dist` exists at runtime (it is created by `npm run build`). The server checks for `client/dist/index.html` at boot.

### Process management

- Use Hostinger's Node.js app manager (or PM2/systemd on a VPS) with auto-restart on failure.
- Health check endpoint for uptime monitors: `GET https://sdg.acu.edu.ng/api/health` → `{ "data": { "status": "ok", "database": "connected" } }`.

---

## 5. Persistent uploads

Uploaded images/PDFs are written to the directory configured by `UPLOAD_DIR` (default `server/storage/uploads`) and recorded in PostgreSQL with URLs `/uploads/<filename>`.

- Ensure the directory is writable by the Node process.
- Prefer an absolute path outside the release directory (e.g. `/home/<user>/acu-sdg-storage/uploads`) so deployments/updates do not delete user uploads.
- Include this directory in backups.

---

## 6. Backups & recovery

**Backup (schedule daily via Hostinger cron):**

```bash
pg_dump "$DATABASE_URL" --format=custom --file="/home/<user>/backups/acu_sdg_$(date +%F_%H%M).dump"
tar -czf "/home/<user>/backups/uploads_$(date +%F_%H%M).tar.gz" -C "/home/<user>/acu-sdg-storage" uploads
```

- Retain at least 14 daily backups; store a copy off-server (e.g. encrypted cloud storage) for disaster recovery.
- Optionally upload to object storage; encrypt if it contains contact/newsletter data.

**Restore:**

```bash
# 1. Stop the application (Hostinger Node.js app / PM2)
# 2. Restore database
pg_restore --clean --if-exists --no-owner --dbname "$DATABASE_URL" /home/<user>/backups/acu_sdg_YYYY-MM-DD_HHMM.dump

# 3. Restore uploads
tar -xzf /home/<user>/backups/uploads_YYYY-MM-DD_HHMM.tar.gz -C "/home/<user>/acu-sdg-storage"

# 4. Start the application and verify:
curl -fsS https://sdg.acu.edu.ng/api/health
```

- Test a restore into a staging database at least quarterly and after schema changes.
- Keep `.env`/secrets in a secure password manager so a fresh deployment can be rebuilt from code + database dump + uploads.

---

## 7. Updates workflow

```bash
git pull
npm ci --include=dev
npx prisma migrate deploy --schema server/prisma/schema.prisma
npm run build
# restart the Node application
```

Check `/api/health`, the homepage, `/admin` login and `/sitemap.xml` after each deploy.

---

## 8. Post-deploy checklist

- [ ] `https://sdg.acu.edu.ng/` loads over HTTPS; HTTP redirects to HTTPS.
- [ ] `https://sdg.acu.edu.ng/api/health` returns `status: ok`, `database: connected`.
- [ ] `https://sdg.acu.edu.ng/robots.txt` and `/sitemap.xml` return 200 and reference the production URL.
- [ ] Run `npm run db:seed -w server` once (if fresh DB) and confirm the 17 goals display.
- [ ] Sign in at `/admin` with the super administrator; **change all demo passwords**, create real staff accounts, delete unused demo accounts.
- [ ] Enable and verify TOTP MFA for all administrator accounts.
- [ ] Update **Site settings**: General, Homepage, Contact (verified official address/email/phone/map), SEO, Analytics (if used).
- [ ] Review every “Sample content” item; replace with verified official ACU information and remove the `isDemo` flag once approved.
- [ ] Confirm demonstration contact email/message seeded records (`Sample enquiry…`, sample subscribers) are removed.
- [ ] Verify security headers (CSP, HSTS, X-Frame-Options, nosniff) via `curl -I`.
- [ ] Configure Cloudflare WAF/rate rules and cache bypass for `/api` and `/admin`.
- [ ] Configure database + uploads backups and confirm one successful restore drill.
- [ ] (Optional) Configure an email provider for password-reset delivery (currently reset links are generated server-side; administrators can also reset passwords in the dashboard).

---

## 9. Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `DATABASE_URL` connection refused | Check Hostinger PostgreSQL host/port, database/user, and that the app server allows outbound connections. Prisma requires `?schema=public` for Postgres. |
| Login appears to succeed but session is lost | Cookies are `Secure` in production — ensure HTTPS is active and Cloudflare SSL is Full (strict), not Flexible. |
| SPA routes show JSON 404 | `client/dist` was not built/available at boot — run `npm run build` and restart. |
| Uploads fail with 413 | File exceeds configured `MAX_IMAGE_MB` / `MAX_PDF_MB`; also check Cloudflare request body limits. |
| Password reset email not received | No SMTP provider is configured in this codebase; wire an email provider in `forgotPassword` (see README) or reset passwords from Admin → Users. |
| Google Fonts blocked | CSP allows `fonts.googleapis.com` / `fonts.gstatic.com`; if you change fonts, update the CSP in `server/src/app.ts`. |
