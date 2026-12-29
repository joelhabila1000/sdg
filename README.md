# Ajayi Crowther University — SDG Portal

Official Sustainable Development Goals portal for **Ajayi Crowther University (ACU), Oyo State, Nigeria** — target domain: **https://sdg.acu.edu.ng**.

A production-oriented full-stack application: a public-facing SDG website and a secure role-based content management dashboard backed by a real PostgreSQL database.

> **Demonstration content notice**
> All seeded projects, publications, news, events, partnerships, galleries, statistics and SDG contributions are **demonstration content** flagged with `isDemo: true` and visibly labelled *"Sample content"* on the website. They do **not** represent verified university achievements, partnerships or research. Only the 17 UN SDG names, colours and goal statements are authoritative reference data. The SDG Office must replace demonstration entries with verified information before launch.

---

## 1. Features

**Public website**
- Homepage: hero, impact statistics, introduction, all 17 SDG tiles, featured projects, latest news, research highlights, upcoming events, partnerships, call-to-action and newsletter signup.
- About ACU SDGs: initiative, vision & mission, sustainability commitment, implementation strategy, institutional framework.
- The 17 Sustainable Development Goals: overview grid plus a dynamic page per goal (official colour, description, ACU contribution, impact statistics, related projects, publications, news and events).
- Projects directory with SDG / stage filters, search and pagination, plus project detail pages.
- Research repository with search (title, author, abstract, journal), SDG filter, pagination, detail pages and downloadable PDFs.
- News & announcements (list + detail), Events (upcoming / past / all + detail), Partnerships (grouped by type), Photo Gallery (with lightbox), Contact page (form, contact details, Google Maps embed), global search, 404 page, forgot/reset password pages.
- SEO: dynamic titles/descriptions, Open Graph/Twitter metadata, canonical links, JSON structured content, `robots.txt`, XML `sitemap.xml`, accessible markup, lazy-loaded images with fallback, code-split routes.

**Administration dashboard (`/admin`)**
- Secure login/logout, optional TOTP multi-factor authentication, account page (profile, password change, MFA setup).
- Overview dashboard with content counts, moderation queue, recent activity and latest messages.
- CMS: manage SDGs, projects, publications (with authors & PDFs), news, events, partnerships, galleries, homepage & site settings.
- Media library with uploads validated by magic bytes (JPG/PNG/WebP images, PDF documents).
- Contact message inbox with statuses/notes; newsletter subscribers management.
- User management with four roles and an approval workflow (draft → pending review → published/rejected).
- Activity (audit) log of administrative actions.

**Roles & approval workflow**

| Role | Capabilities |
| --- | --- |
| **Super Administrator** | Full access. Manages users, site settings, all content, approvals, messages, subscribers and audit logs. |
| **Administrator** | Manages and publishes all content, approves/rejects submitted content, manages messages, subscribers and partners/galleries. |
| **Editor** | Creates and edits content; can only save drafts or submit for review. Cannot publish, approve, delete or view messages/users/settings. |
| **SDG Coordinator** | Manages assigned SDG categories and content linked to those SDGs; saves drafts/submits for review. |

All authorization is enforced on the backend — frontend route guards are only a usability aid.

---

## 2. Technology stack

- **Frontend:** React 19, Vite 8, TypeScript, Tailwind CSS 4, React Router 7, Lucide icons, Framer Motion.
- **Backend:** Node.js, Express 5, TypeScript, REST API, Zod validation.
- **Database:** PostgreSQL with Prisma ORM (migrations + seed script).
- **Security:** Argon2id password hashing, HTTP-only/Secure/SameSite session cookies, CSRF double-submit protection, TOTP MFA, account lockout, rate limiting, Helmet security headers + CSP, RBAC on every protected endpoint, upload type/size validation, audit logging, soft deletion for important content.
- **Local dev database:** real PostgreSQL binaries via `embedded-postgres` (no system install needed). Production uses standard PostgreSQL (e.g. Hostinger).

---

## 3. Project structure

```text
acu-sdg-portal/  (repository root)
├── client/                     # React + Vite frontend
│   ├── public/
│   │   ├── media/demo/         # demonstration images & sample PDF
│   │   └── favicon.svg
│   └── src/
│       ├── components/         # UI primitives, cards, layouts, admin widgets
│       ├── contexts/           # site settings, auth, toasts
│       ├── hooks/              # async data, debounce, SEO metadata
│       ├── lib/                # API client (CSRF-aware), types, formatting, analytics
│       └── pages/
│           ├── public/         # public pages (Home, About, Goals, Projects, ...)
│           └── admin/          # admin dashboard pages
├── server/                     # Express + Prisma API
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── scripts/                # embedded postgres start/stop, sample PDF generator
│   ├── storage/uploads/        # uploaded media (gitignored)
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── routes/
│       ├── services/
│       ├── types/
│       ├── utils/
│       └── validators/
├── .env.example
├── DEPLOYMENT.md
└── README.md
```

---

## 4. Local development

**Prerequisites:** Node.js 20+ (tested on Node 24) and npm.

```bash
# 1. Install dependencies (if your npm is configured with omit=dev, use --include=dev)
npm install --include=dev

# 2. Configure the server environment
cp .env.example server/.env      # then edit secrets as needed

# 3. Start the local PostgreSQL database (embedded real PostgreSQL on port 5432)
npm run db:start                 # keep this running in a separate terminal

# 4. Apply migrations and seed the database
npm run db:migrate               # prisma migrate dev
npm run db:seed

# 5. Run the API (http://localhost:4000) and the Vite dev server (http://localhost:5173)
npm run dev
```

- Vite proxies `/api`, `/uploads`, `/robots.txt` and `/sitemap.xml` to the API so cookies/CSRF work same-origin.
- To use your own PostgreSQL instead of the embedded one, set `DATABASE_URL` in `server/.env` and skip `npm run db:start`.
- Stop the embedded database with `npm run db:stop` or `Ctrl+C` in its terminal.
- On Windows you can run `npm run dev -w client` / `npm run dev -w server` separately if preferred.

### Seeded demonstration accounts

Passwords come from `server/.env` (`SEED_*_PASSWORD`, default `ChangeMe!2026`). **Change them before any real deployment.**

| Role | Email (default) | Password (default) |
| --- | --- | --- |
| Super Administrator | `admin@acu.edu.ng` | `ChangeMe!2026` |
| Administrator | `administrator@acu.edu.ng` | `ChangeMe!2026` |
| Editor | `editor@acu.edu.ng` | `ChangeMe!2026` |
| SDG Coordinator (SDG 4 & 13) | `coordinator@acu.edu.ng` | `ChangeMe!2026` |

Sign in at `/admin` (or `/admin/login`).

### Useful scripts

| Command (root) | Purpose |
| --- | --- |
| `npm run dev` | Run API + client dev servers together |
| `npm run build` | Build server (tsc → `server/dist`) and client (Vite → `client/dist`) |
| `npm run start` | Start production API server (serves API + built SPA + uploads) |
| `npm run typecheck` | Type-check both workspaces |
| `npm run db:start` / `npm run db:stop` | Start/stop embedded local PostgreSQL |
| `npm run db:migrate` | Create/apply Prisma migrations (dev) |
| `npm run db:seed` | Seed 17 SDGs, demo content, settings and demo accounts (idempotent) |

---

## 5. API overview

All API routes are under `/api`. Responses use `{ "data": ... }` (with `meta` for paginated lists); errors use `{ "error": { "code", "message", "details?" } }`.

| Area | Routes |
| --- | --- |
| Auth | `POST /api/auth/login`, `/mfa/verify`, `/logout`, `/forgot-password`, `/reset-password`, `/change-password`, `/mfa/setup`, `/mfa/enable`, `/mfa/disable`; `GET /api/auth/me`; `PATCH /api/auth/profile` |
| Public | `GET /api/public/site`, `/home`, `/sdgs`, `/sdgs/:slug`, `/projects`, `/projects/:slug`, `/publications`, `/publications/:id`, `/news`, `/news/:slug`, `/events`, `/events/:slug`, `/partnerships`, `/galleries`, `/galleries/:slug`, `/search` |
| Public forms | `POST /api/public/contact`, `POST /api/public/newsletter` (CSRF + rate-limited + honeypot) |
| Admin | `/api/admin/overview`, `/sdgs`, `/projects`, `/publications`, `/news`, `/events`, `/partnerships`, `/galleries`, `/media`, `/messages`, `/subscribers`, `/users`, `/settings`, `/activity-logs` (GET/POST/PATCH/DELETE + `POST /api/admin/workflow/:resource/:id/submit|approve|reject`) |
| Ops | `GET /api/health`, `GET /robots.txt`, `GET /sitemap.xml`, static `/uploads/*` |

Mutations require the `X-CSRF-Token` header matching the `acu_sdg_csrf` cookie (the SPA handles this automatically via its API client).

---

## 6. Security summary

- Argon2id password hashing (19 MiB, t=2, p=1).
- Server-side session records (SHA-256 hashed tokens) stored in HTTP-only, SameSite=Lax cookies; `Secure` in production. No tokens or credentials in `localStorage`.
- CSRF: double-submit cookie + header check, bound to the session token after login and rotated at every login.
- Login rate limiting (per IP) plus per-account lockout after 5 failed attempts for 15 minutes; timing-equalised responses.
- Optional TOTP two-factor authentication (QR code + manual key) for staff accounts.
- Password reset tokens: random 32 bytes, stored hashed, single-use, 1-hour expiry; password change/reset revokes all sessions.
- RBAC enforced on every protected endpoint (including coordinator SDG scoping), plus ownership/safe-guard rules (e.g. cannot deactivate/delete own super-admin account, last super admin protected).
- Zod validation on every mutating endpoint; parameterised queries via Prisma; React escapes all rendered content (no `dangerouslySetInnerHTML`).
- Helmet: CSP, HSTS (prod), frame-deny, nosniff, referrer policy; `trust proxy` for Cloudflare/Hostinger reverse proxies.
- Uploads: memory-buffered, validated by magic bytes (never trusting client MIME), size limits (5 MB images / 15 MB PDFs), random filenames, PDFs served as attachments, `X-Content-Type-Options: nosniff`.
- Audit logging of logins, content changes, approvals, uploads, user and settings changes.
- Rate limits on API, auth, public forms, password resets and uploads.
- Secrets and DB credentials only from environment variables.

**Notes / limitations**
- Email delivery is **not** wired to an SMTP provider in this codebase. In development, password-reset links are written to the server log; in production, configure your email provider to send the generated link (see `server/src/controllers/authController.ts`, `forgotPassword`). Administrators can also reset passwords from the dashboard.
- Official SDG Office contact details were intentionally not invented; update them in **Admin → Site settings → Contact**.
- Search-engine prerendering is achieved via dynamic metadata, sitemap, robots and structured data; the SPA is served with long-term caching for hashed assets.

---

## 7. Deployment

Production deployment (Hostinger Business Hosting + Cloudflare, DNS for `sdg.acu.edu.ng`, backup & recovery) is documented in **[DEPLOYMENT.md](./DEPLOYMENT.md)**.

Quick summary: build both workspaces, run `prisma migrate deploy`, seed once, set production environment variables, start `node server/dist/index.js` (it also serves the built SPA and uploads), point Cloudflare DNS `sdg` at the host with Full (strict) SSL — without touching the main ACU website, its DNS or database.

### Vercel

The repository also deploys to Vercel (`vercel.json`): the client is served as static output from `client/dist`, and the Express API runs as a serverless function at `api/index.ts`.

- **Database:** a hosted PostgreSQL (Neon) via `DATABASE_URL`. Apply migrations before the first deploy: `npx prisma migrate deploy --schema server/prisma/schema.prisma`.
- **Environment variables:** `DATABASE_URL`, `SESSION_SECRET`, `PUBLIC_URL`, `CLIENT_ORIGIN`, `UPLOAD_DIR=/tmp/uploads`, `MAX_IMAGE_MB=4`, `MAX_PDF_MB=4`.
- **Uploads:** stored in the database (`MediaFile` table, served from `/uploads/:filename`) because serverless filesystems are ephemeral. Vercel caps request bodies at 4.5 MB, so upload limits must stay below that.
- **Seeding:** `DATABASE_URL="..." npm run db:seed -w server` (use the unpooled URL).
