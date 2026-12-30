# Deployment Guide — sdg.acu.edu.ng

Target platform: **Hostinger Web/Cloud Hosting** — deployed as a **Node.js Web App** from GitHub — with **Hostinger MySQL** as the database, behind Hostinger's SSL (optionally fronted by Cloudflare DNS/WAF).

> **Important independence rule:** only create/manage the **`sdg.acu.edu.ng`** subdomain. Do **not** modify the main `acu.edu.ng` website, its DNS records or its database.

How the app runs on Hostinger: the Express server (`server/dist/index.js`) serves the REST API under `/api`, uploaded media under `/uploads`, `robots.txt`/`sitemap.xml`, and the built React SPA from `client/dist` — all on one origin. Hostinger installs dependencies, runs the root `build` script (which runs `prisma generate` and builds server + client), and starts the entry file, keeping it running (with automatic restart on crash).

---

## 1. Create the MySQL database (hPanel)

1. In hPanel open your website → **Databases** → **Add database** → **Hostinger MySQL** → **Create a new database**.
2. Enter a database name and username (e.g. `sdg_base`, `sdg_user`) and let hPanel generate the password. **Copy the password — it is shown only once.**
3. On the database page, copy the connection details:
   - **Host:** `127.0.0.1` (use `127.0.0.1`, **not** `localhost` — Node resolves `localhost` to IPv6 `::1`, which the DB user is not granted)
   - **Port:** `3306`
   - **Database / Username / Password:** as created
   - Node.js `DATABASE_URL` format: `mysql://USER:PASSWORD@127.0.0.1:3306/DATABASE`
4. Add this database to your Node.js app (or paste `DATABASE_URL` into the app's environment variables in step 3). The `DATABASE_URL` on the app must use `127.0.0.1`.

> URL-encode special characters in the password (e.g. `@` → `%40`). If hPanel offers **Add to app**, it writes `DATABASE_URL` for you and redeploys.

The included migration creates every table with `utf8mb4_unicode_ci`, which is what keeps the site search case-insensitive (the previous PostgreSQL-only `mode: "insensitive"` filters were removed for MySQL).

---

## 2. Deploy the app from GitHub (hPanel)

1. Push this repository to GitHub (`main` branch) — the repo is already connected to `github.com/joelhabila1000/sdg`.
2. In Hostinger hPanel: **Websites → Add website → I have a site → Deploy from Git**, select the repository and the `main` branch.
3. On the deploy settings screen set:

| Setting | Value |
| --- | --- |
| Application type | **Express.js** (or Other if Express isn't auto-detected) |
| Root directory | `/` (repository root; monorepo workspaces are detected via `package-lock.json`) |
| Node version | **22** (required — `helmet@9` and the root `engines` field require Node `>=22`; Node 20 crashes at startup) |
| Package manager | **npm** |
| Build script | **`build`** (runs `prisma generate && tsc` for the server, then the Vite build for the client) |
| Output directory | *(leave blank — Express deploys the whole root directory)* |
| Entry file | **`server.js`** (root shim that loads `server/dist/index.js` after the build; `server/dist/index.js` also works when Root directory is `/`) |

4. Add the environment variables in the same screen (or afterwards under **Deployments → Environment variables**):

```dotenv
NODE_ENV=production
PUBLIC_URL=https://sdg.acu.edu.ng
CLIENT_ORIGIN=https://sdg.acu.edu.ng

# From hPanel → Databases → your database. Must use 127.0.0.1, not localhost.
DATABASE_URL=mysql://USER:PASSWORD@127.0.0.1:3306/DATABASE

# Generate with: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
SESSION_SECRET=<64+ random characters>
SESSION_COOKIE_NAME=acu_sdg_session
SESSION_TTL_HOURS=12
CSRF_COOKIE_NAME=acu_sdg_csrf

# Optional overrides (defaults are fine; uploads are stored in MySQL)
MAX_IMAGE_MB=5
MAX_PDF_MB=15

# Only needed while running the seed script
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
- **Do not set `PORT`.** Hostinger assigns the port at runtime and passes it as `process.env.PORT`; the server already binds to it (`server/src/config/env.ts`).
- In production the session cookie is `Secure` + `SameSite=Lax` + `HttpOnly`; HTTPS must be active.
- `UPLOAD_DIR` can be left unset. Uploaded files are stored in MySQL (`MediaFile.data` as `LONGBLOB`) and served from `/uploads/:filename`, so no persistent filesystem is needed.
- Never commit real secrets. The app reads them from the process environment (and `.env` if present, which it won't be on Hostinger).

5. Click **Deploy**. Hostinger installs dependencies and runs `npm run build` (build limit: 15 minutes; the first build also downloads Prisma engines). The root `postinstall` script (`scripts/postinstall.js`) runs the server + client build during dependency installation whenever the build output is missing, so `server/dist/index.js` is produced even if the Build script is set to **None**; build tooling (`typescript`, `vite`, `prisma`, `@types/*`) is in `dependencies` so it installs with `NODE_ENV=production`. If the app fails to boot, open **Runtime logs** in hPanel — the most common cause is a missing environment variable.

---

## 3. Create the schema and seed once

The MySQL database starts empty. Apply the migration and seed it. The easiest route is from your computer against the Hostinger database over a temporary remote connection:

1. In hPanel open the database → **External connections** → **Allow IP** → enter your current public IP (or **Any IP address** temporarily).
2. Note the **Hostname** shown there (e.g. `srv123.hstgr.io`) — remote clients use port `3306`.
3. From the project root, run the migration and seed against the remote database:

```bash
export DATABASE_URL="mysql://USER:PASSWORD@srv123.hstgr.io:3306/DATABASE"
# PowerShell: $env:DATABASE_URL="mysql://USER:PASSWORD@srv123.hstgr.io:3306/DATABASE"

npm ci --include=dev
npm run db:deploy      # npx prisma migrate deploy (applies server/prisma/migrations)
npm run db:seed        # creates the 17 SDGs, settings, demo accounts, demo content
```

Run `db:seed` from the project root so `dotenv` picks up `SEED_*` values from `server/.env`; real values can also be passed as environment variables for the command.

4. Remove the allowed IP under **External connections** when done.

Alternative (SSH, if your plan provides SSH access): connect to the hosting account, `cd` into the deployed app directory, and run the same two commands with the internal URL `mysql://USER:PASSWORD@127.0.0.1:3306/DATABASE`.

Immediately after seeding, sign in at `/admin` (default password `ChangeMe!2026`), change all demo passwords or replace the demo accounts, and enable TOTP MFA for administrators.

> The migration is a fresh MySQL schema. If you have real content in an old PostgreSQL database that must be preserved, export it as SQL/CSV and import into MySQL before seeding (the two products' dumps are not interchangeable); otherwise the seed repopulates the demonstration content.

---

## 4. Domain, HTTPS and Cloudflare

- In hPanel → **Domains** (or when creating the Web App) attach **`sdg.acu.edu.ng`** and enable the free SSL certificate (AutoSSL / Let's Encrypt). Hostinger serves the app over HTTPS.
- If `acu.edu.ng` is managed in Cloudflare, add only this record and leave everything else untouched:

| Type | Name | Content | Proxy |
| --- | --- | --- | --- |
| CNAME | `sdg` | Hostinger target provided for the domain | Proxied (optional, orange cloud) |

Edge settings if Cloudflare is in front (scope to `sdg.acu.edu.ng`):
- **SSL/TLS:** Full (strict) — the origin already speaks HTTPS.
- **Always Use HTTPS:** On.
- **Cache rules:** cache only static assets (`/assets/*`, `/media/*`). **Bypass cache** for `/api/*`, `/admin/*`, `/uploads/*` and HTML.
- **WAF:** add a rate-limiting rule for `POST /api/auth/login` as an extra layer in front of the app's own limiter (the app already rate-limits per IP, locks accounts after 5 failed attempts, and trusts one proxy hop via `trust proxy`).
- Do not enable "Under Attack" mode unless needed.

---

## 5. Verify after deploy

```bash
curl -fsS https://sdg.acu.edu.ng/api/health
# → {"data":{"status":"ok","database":"connected"}}
```

- [ ] `https://sdg.acu.edu.ng/` loads over HTTPS; HTTP redirects to HTTPS.
- [ ] `https://sdg.acu.edu.ng/api/health` returns `status: ok`, `database: connected`.
- [ ] `/robots.txt` and `/sitemap.xml` return 200 and use the production URL.
- [ ] The 17 SDGs and seeded content display (confirms migration + seed).
- [ ] Sign in at `/admin`, change demo passwords, create real staff accounts, remove unused demo accounts.
- [ ] Enable and verify TOTP MFA for administrators.
- [ ] Update **Site settings** (General, Homepage, Contact, SEO, Analytics) and review all “Sample content” items (remove `isDemo` once verified).
- [ ] Upload an image in Admin → Media and confirm it appears from `/uploads/…` (stored in MySQL).
- [ ] Check security headers with `curl -I` (CSP, HSTS, X-Frame-Options, nosniff).

---

## 6. Hostinger hosting behavior and limits (know these)

These are properties of Hostinger's Node.js Web Apps on shared/cloud plans (not VPS):

- **On-demand process:** the app is stopped after a period without traffic and starts on the next request (a small cold-start delay on the first visitor after idle). Sessions are stored in MySQL, so users stay signed in.
- **Request timeout 120 s**, one long-running Node process, **no inbound WebSockets** and no always-running background workers. This app uses none of those; nothing needs a cron job.
- **No custom ports:** always listen on `process.env.PORT` (already the case).
- **In-memory rate limiter** resets when the process restarts/sleeps — acceptable since the database-backed lockout, CSRF and sessions live in MySQL; Cloudflare/edge rate limiting is an optional extra layer.
- **Database storage limit:** practical limit from your plan (tracks DB size). Uploaded media lives in MySQL (`MediaFile`), so watch the database size and keep upload fields capped (`MAX_IMAGE_MB`, `MAX_PDF_MB`). Hostinger shows a warning when a database nears its limit.
- **Build limit:** dependency install and build each have a 15-minute cap; keep the build lean (it now runs `prisma generate`, server `tsc` and client Vite build).

---

## 7. Backups & recovery

Uploaded files live in MySQL, so a database dump is a complete backup of content + media + users.

- Hostinger takes automatic backups — verify their frequency in hPanel → **Backups**.
- Export a dump regularly via **hPanel → Databases → phpMyAdmin → Export** (Quick, SQL), and keep copies off-server (encrypted storage).
- Import a dump via **phpMyAdmin → Import** (or `mysql -u USER -p DATABASE < dump.sql` over SSH) to restore.
- Keep production secrets (`DATABASE_URL`, `SESSION_SECRET`, seed passwords) in a password manager so a fresh deployment can be rebuilt from code + dump.

---

## 8. Updates workflow

- Push to `main` on GitHub → Hostinger rebuilds and redeploys automatically (watch **Deployments** in hPanel; roll back to an earlier deployment if a build breaks).
- When the Prisma schema changes:
  1. Locally create the migration (`npm run db:migrate -w server`, against a MySQL dev database) and commit it.
  2. After the push, apply it to Hostinger following **section 3 step 3** (`npm run db:deploy` with a temporary allowed IP, or via SSH).
- Check `/api/health`, the homepage, `/admin` login and `/sitemap.xml` after each deploy.

---

## 9. Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `Access denied for user '…'@'::1'` / connection refused | `DATABASE_URL` uses `localhost`; change the host to `127.0.0.1` (Node resolves `localhost` to IPv6). |
| Build fails at `prisma generate` | Check the build log in **Deployments**. The build script must be `build` (root `package.json`) and Node 20/22 selected; `prisma generate` runs inside the server workspace build. |
| Deploy fails: "Entry file not found" | Hostinger resolves the entry file **relative to the Root directory**, and auto-detects `server` as the monorepo root because it has its own `package.json`. Keep Root directory at `/` (so the root `build` script builds both server and client) and set Entry file to **`server.js`** — the root shim that loads the compiled `server/dist/index.js`. If Root is `server`, the entry must be `dist/index.js` instead, but then only the server builds and `client/dist` is missing. Also confirm the build log produced `server/dist/index.js`; a failed build (e.g. `tsc`/`vite` missing because devDependencies were omitted) leaves the file absent. |
| App boots, then crashes: "Invalid environment configuration" | Missing required env var — check `DATABASE_URL`, `SESSION_SECRET` (min 16 chars), `NODE_ENV`, `PUBLIC_URL`, `CLIENT_ORIGIN` in hPanel. |
| App doesn't start / port error | A `PORT` env var was set in hPanel; remove it so Hostinger's assigned `process.env.PORT` is used. |
| `/api` works but pages 404 | Entry file must be `server.js` (or `server/dist/index.js` with Root `/`) and the build must have produced `client/dist/index.html`; redeploy with the settings from section 2. |
| Login succeeds but session is lost | HTTPS not active, or Cloudflare SSL is "Flexible" — use Full (strict) with a valid certificate on Hostinger. Cookies are `Secure` in production. |
| Uploads fail with 413 | File exceeds `MAX_IMAGE_MB` / `MAX_PDF_MB`; also check any Cloudflare/proxy body limit. |
| Search results don't match case | Verify the tables use a case-insensitive collation — the provided migration creates them as `utf8mb4_unicode_ci`. |
| `prisma migrate deploy` can't connect from your computer | Add your IP under **Databases → External connections → Allow IP** and use the remote hostname + port 3306 shown there. |
| First request after idle is slow | Expected: Hostinger starts the Node process on demand after inactivity. |
| Password reset email not received | No SMTP provider is configured in this codebase; wire one in `forgotPassword` (see README) or reset passwords from Admin → Users. |
| Google Fonts blocked | CSP allows `fonts.googleapis.com` / `fonts.gstatic.com`; if you change fonts, update the CSP in `server/src/app.ts`. |
