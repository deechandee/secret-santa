# Secret Santa — Personalized Santa Video Greetings

A modern, minimal web application and admin CMS for selling personalized Santa video greetings and Christmas keepsakes, built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma**, and **SQLite**.

## Features
- **Public Storefront**: Modern minimal responsive design (360px–1920px), warm off-white palette, dynamic admin-configurable festive accent color, subtle scroll reveals honoring `prefers-reduced-motion`, sticky header & mobile CTA bar.
- **Built-in i18n**: English default at `/` + Sinhala at `/si`, plus dynamic language creation/toggling from the Admin Panel with automatic English fallback and `hreflang` SEO tags.
- **Multi-Step Order Flow**: Package selection → Children's names (1–5) → Private photo uploads (up to 6, magic-byte validated) → Parent details → Review & submit, with optional redirect to an admin-configured Stripe/PayPal payment link.
- **Free Christmas Extras**: Interactive *Free Letter to Santa* form and *Official Nice List Certificate* downloadable PDF generator (supports English & Sinhala).
- **Privacy-First**: Cookie consent banner (Accept / Reject / Customize) gating optional analytics loading, plus authenticated-only access to uploaded order photos.
- **Full Admin Panel (`/admin`)**: Bcrypt-hashed login, `httpOnly` cookie sessions, CSRF protection, rate-limited login, dashboard KPIs, order management & CSV export, per-language content & SEO editors, drag-to-reorder FAQs, media library, accent color picker, and automatic 20-version backup & restore.

---

## Local Setup & Installation

### 1. Prerequisites
- **Node.js** 20+ (tested on Node 26)
- **npm** 10+

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your values:
```bash
cp .env.example .env
```

Required variables in `.env`:
```env
# SQLite database path (relative to prisma/ directory)
DATABASE_URL="file:./dev.db"

# Initial admin account created by the seed script (never hardcode in source)
ADMIN_EMAIL="admin@yourdomain.com"
ADMIN_PASSWORD="ChooseAStrongPassword123!"

# Generate a random 64-char hex secret: `openssl rand -hex 32`
SESSION_SECRET="your-64-char-random-secret"

# Public origin used for sitemap.xml, robots.txt, Open Graph, and hreflang
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
```

### 4. Run Database Migrations & Create the First Admin
```bash
npx prisma generate
npx prisma migrate dev
npm run db:seed
```
The seed script reads `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`, hashes the password with bcrypt (12 rounds), creates the initial admin user, seeds English & Sinhala content, placeholder packages, generic FAQs, and an initial backup snapshot.

### 5. Run Locally
**Development mode:**
```bash
npm run dev
```

**Production build locally:**
```bash
npm run build
npm run start
```
- Public site (English): `http://localhost:3000`
- Public site (Sinhala): `http://localhost:3000/si`
- Admin panel: `http://localhost:3000/admin`

---

## Useful Scripts
- `npm run dev` — Start Next.js dev server
- `npm run build` — Build production bundle
- `npm run start` — Start production server
- `npm run typecheck` — TypeScript check (`tsc --noEmit`)
- `npm run lint` — ESLint check
- `npm run db:seed` — Seed initial admin & default content (safe/idempotent to re-run)

---

## Deployment Guides

> **Important note on SQLite & Uploads:** SQLite (`file:./dev.db`) and local uploaded files (`storage/uploads/`) require a **persistent filesystem**. Serverless platforms like Vercel have ephemeral disks — for Vercel, switch Prisma to PostgreSQL and store uploads in object storage (e.g. S3/R2/Vercel Blob). For a VPS, you can run SQLite + local disk directly on persistent storage.

### Option A: Deploy on a VPS (Ubuntu / Debian / DigitalOcean / Hetzner) — SQLite Supported
1. Provision a Linux VPS with Node.js 20+, Nginx (or Caddy), and PM2.
2. Clone the repository and create a production `.env` (set `NEXT_PUBLIC_SITE_URL="https://yourdomain.com"`, strong `ADMIN_PASSWORD`, and a fresh `SESSION_SECRET`).
3. Ensure the database and upload directory live on a persistent disk path (and back up `prisma/dev.db` and `storage/uploads/` regularly via cron):
   ```bash
   npm ci
   npx prisma generate
   npx prisma migrate deploy
   npm run db:seed
   npm run build
   pm2 start npm --name "secret-santa" -- start
   pm2 save
   ```
4. Configure Caddy or Nginx as an HTTPS reverse proxy forwarding port `443` → `127.0.0.1:3000` (with `client_max_body_size 35M;` for multi-photo order uploads). Because `NEXT_PUBLIC_SITE_URL` starts with `https://`, admin session cookies automatically enable the `Secure` flag.

### Option B: Deploy on Vercel (Switch from SQLite to PostgreSQL)
Because Vercel's serverless filesystem is read-only/ephemeral, switch the database to a managed PostgreSQL provider (Neon, Supabase, Railway, or Vercel Postgres):

1. Update `prisma/schema.prisma`:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
2. Update `DATABASE_URL` in `.env` and Vercel Project Environment Variables to your Postgres connection string (`postgresql://USER:PASSWORD@HOST:5432/DB?sslmode=require`).
3. Recreate or deploy migrations against PostgreSQL:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```
4. Set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, and `NEXT_PUBLIC_SITE_URL` (`https://yourdomain.com`) in Vercel → Settings → Environment Variables.
5. For persistent image uploads on serverless, update `src/lib/uploads.ts` and `src/app/api/files/[folder]/[filename]/route.ts` to write/read from object storage (e.g., AWS S3, Cloudflare R2, or Vercel Blob) instead of local `storage/uploads/`.
6. Push to GitHub and import the repository in Vercel.
