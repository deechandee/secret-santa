# Architectural & Design Decisions (`DECISIONS.md`)

Because this project was built fully autonomously without stopping to ask clarifying questions, every non-obvious choice is documented below.

## 1. Visual Design & Theme Tokens
- **Default Accent Color**: Chose **Deep Festive Red (`#8B1E2D`)** on a warm off-white canvas (`#FAF7F2`) with soft gold (`#8A6518` tuned to meet WCAG AA contrast on light surfaces) for small highlights only.
- **Dynamic Color Token Derivation**: When the admin changes the accent color in `/admin → Settings & Languages`, `src/lib/color.ts` automatically computes `--accent`, `--accent-hover`, `--accent-soft`, `--accent-contrast`, and their space-separated RGB channel variants (`--accent-rgb`, etc.). This ensures Tailwind opacity modifiers work dynamically and text placed on buttons always preserves WCAG AA contrast.
- **Typography & Self-Hosted Fonts**: Used `Playfair Display` (headings), `Plus Jakarta Sans` (body), and `Noto Sans Sinhala` (Sinhala script) via self-hosted `@fontsource` packages instead of runtime Google Fonts CDN requests. This guarantees offline/reproducible builds, zero third-party font requests before cookie consent, and high Lighthouse scores.
- **Sinhala Readability**: Added a scoped `[lang="si"]` line-height adjustment (`1.32`) for headings so Sinhala ascenders and vowel signs never crowd vertically.

## 2. Internationalization (i18n) Architecture
- **URL Structure**: English (`en`) is served cleanly at unprefixed URLs (`/`, `/order`, `/letter`, `/certificate`, `/contact`, `/privacy`, `/refund`, `/terms`) via Next.js middleware internal rewrites to `/en/...`. Additional languages (e.g. Sinhala `/si`, or any language added dynamically in Admin such as `/ta` or `/fr`) are served at `/<lang>/...`. Visiting `/en` redirects canonically to `/`.
- **Dynamic Language Creation**: Languages live in the `Language` SQLite table rather than hardcoded route arrays, so adding or disabling a language in `/admin` takes effect immediately with zero code changes or rebuilds.
- **Fallback Chain**: `getLocalizedBundle()` deep-merges `DEFAULT_EN_CONTENT` ← database `en` translations ← database `<lang>` translations, ignoring empty strings in overrides so any missing or blank translation gracefully falls back to English.

## 3. Database, Storage & Content Backups
- **Prisma 6 + SQLite**: Selected Prisma 6 (`prisma@6`) with SQLite (`DATABASE_URL="file:./dev.db"`) for zero-config local execution and straightforward migration to PostgreSQL in production (documented in `README.md`).
- **Private Order Photos vs. Public Media**: Uploaded files are saved under `storage/uploads/` (outside `public/`, because Next.js production servers cache the `public/` file manifest at build time) and served through `/api/files/[folder]/[filename]`.
  - `media` and `logo` images are publicly readable with immutable caching.
  - `orders` photos require an authenticated admin session (`401 Unauthorized` for anonymous requests) to protect children's photo privacy.
  - All uploads validate file size (≤ 5 MB), check actual file **magic bytes** (JPEG/PNG/WebP/GIF), and generate cryptographically random safe filenames.
- **Atomic Auto-Backups (Last 20 Versions)**: Before any content, product, FAQ, testimonial, stat, language, or settings mutation in `/admin`, `createContentBackup()` captures a full JSON snapshot of all 7 content tables and prunes snapshots beyond the 20 most recent. Restoring a version creates a safety backup first and restores atomically inside a Prisma `$transaction`.

## 4. Admin Authentication & Security
- **Session Storage**: Random 32-byte session tokens are HMAC-SHA256 hashed before storing in `AdminSession` and issued in an `httpOnly`, `SameSite=Lax` cookie (`ss_admin_session`). `Secure` is enabled automatically when `NEXT_PUBLIC_SITE_URL` uses `https://` or `COOKIE_SECURE=true`, allowing `next start` over `http://localhost:3000` to work seamlessly during local testing.
- **CSRF Protection**: Every authenticated session stores a unique `csrfToken`. All mutating `/api/admin/*` routes verify both the `x-csrf-token` header (timing-safe comparison) and that `Origin` matches `Host` when present.
- **Login Rate Limiting**: Persisted in the `LoginAttempt` table (no Redis required). After 5 failed attempts within 15 minutes per IP or email, `/api/admin/login` returns HTTP `429 Too Many Requests` with `Retry-After`.
- **CSV Export Safety**: `/api/admin/orders?format=csv` neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`) by prefixing risky cell values with a single quote.

## 5. Nice List Certificate PDF Generation
- **Client-Side High-Res Canvas + `pdf-lib`**: Standard PDF built-in fonts do not support Sinhala or many non-Latin Unicode scripts. Rendering the certificate onto a 1754×1240 (A4 Landscape @ 150 DPI) HTML5 Canvas using loaded page fonts (`Playfair Display` + `Noto Sans Sinhala`) and embedding it into an A4 Landscape `.pdf` via `pdf-lib` produces crisp print-ready PDFs in both English and Sinhala completely offline with zero server CPU load.

## 6. Placeholder Data & Honesty Policy
- **Zero Fake Social Proof**: `Testimonial` and `StatItem` tables are seeded empty, and both sections remain completely hidden on the public homepage until the store owner enters real reviews or real figures in `/admin`.
- **Clear Placeholders**: Seeded product prices (`$29`, `$15`, `$49`, `$9`) are explicitly labeled as placeholder pricing editable in Admin. All three legal pages (`Privacy Policy`, `Refund Policy`, `Terms of Service`) are clearly marked `[TEMPLATE — review with a lawyer]`.
- **Countdown Default**: Seeded dynamically to 9 days ahead of initial seed so the countdown is immediately visible and functional; editable anytime in Admin Settings.
- **Analytics Consent**: Analytics scripts are never injected on initial load. Only if the admin configures a Measurement ID **and** the visitor clicks Accept (or enables Analytics in Customize) is the tag loaded dynamically.
