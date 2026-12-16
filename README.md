# Terminal Portfolio & Admin CMS (Next.js)

Full-stack desktop-style **Terminal Portfolio & Admin CMS** built with **Next.js (App Router)**, **React 19**, **TailwindCSS v4**, **TypeScript**, **MongoDB + Mongoose**, **Zod**, **JWT (Access + Refresh Tokens via HTTP-only Cookies & Headers)**, and **pnpm**.

## Architecture

- **`src/app/`**: Next.js App Router pages (`/` portfolio, `/testimonial/[token]` public feedback invite, `/admin/login`, `/admin/*` CMS dashboard) and full REST API Route Handlers (`/api/*`, `/api/v1/*`, `/uploads/*`)
- **`src/models/`**: Mongoose models with HMR/serverless-safe caching
- **`src/services/`**: Authoritative regional pricing engine, exchange-rate caching, and client API/Cloudinary upload helpers
- **`src/seed.ts` & `src/scripts/seedProjects.ts`**: Idempotent MongoDB seeding with all default portfolio content, themes, pricing config, scraped projects, and work experience
- **`vercel.json`**: Vercel deployment configuration (pnpm + Next.js + `/api/v1` rewrites + API function limits)

## Quick Start

### 1. Configure Environment
Ensure MongoDB is running locally (`mongodb://127.0.0.1:27017/terminal-portfolio`) or set `MONGO_URI` in `.env` (copy from `.env.example`).

### 2. Install & Run with pnpm
```bash
pnpm install
pnpm dev
```

On first API request, MongoDB is automatically seeded (unless `SKIP_BOOT_SEED=true`), or you can run seed scripts manually:
```bash
pnpm seed
pnpm seed:force
pnpm seed:projects
pnpm seed:projects:replace
```

Open `http://localhost:3000` for the Terminal Portfolio and `http://localhost:3000/admin` for the JWT-protected Admin CMS.

## Scripts

- `pnpm dev` — Start Next.js dev server
- `pnpm build` — Build production Next.js bundle
- `pnpm start` — Start production Next.js server
- `pnpm typecheck` — Run TypeScript type checking
- `pnpm test` — Run pricing engine unit and API integration tests
- `pnpm seed` — Run database seed (`pnpm seed:force` to re-run)
- `pnpm seed:projects` — Upsert scraped projects & experiences (`pnpm seed:projects:replace` to replace all)

## Key API Endpoints

All endpoints are available under `/api/*` (and `/api/v1/*` via rewrite):

- **Health**: `GET /api/health`
- **Auth**: `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Bootstrap**: `GET /api/portfolio`
- **Config & Appearance & SEO**: `GET /api/config`, `PUT /api/config`, `PATCH /api/config/appearance`, `PUT /api/config/seo`, `POST /api/config/wallpapers`, `DELETE /api/config/wallpapers/:id`, `POST /api/config/wallpapers/sync`
- **About & Custom Tools**: `GET /api/about`, `PUT /api/about`, `POST /api/about/custom-tools`, `PUT /api/about/custom-tools/:id`, `PATCH /api/about/custom-tools/:id/visibility`, `DELETE /api/about/custom-tools/:id`
- **Projects / Experience / Skills / Education**: `GET`, `POST`, `PUT /:id`, `PATCH /reorder`, `DELETE /:id`
- **Testimonials & Invites**: `GET`, `POST`, `PUT /:id`, `PATCH /reorder`, `DELETE /:id`, `GET /invite/:token`, `POST /public/:token`, `POST /public/upload-avatar`, `GET/POST /invites`, `DELETE /invites/:id`
- **Contact & Inbox**: `GET /api/contact`, `PUT /api/contact`, `POST/GET /api/contact/messages`, `PATCH /api/contact/messages/:id/read`, `DELETE /api/contact/messages/:id`
- **Admin Themes**: `GET /api/admin-themes/active`, `GET/POST /api/admin-themes`, `PUT/DELETE /api/admin-themes/:id`, `PATCH /api/admin-themes/:id/activate`
- **Pricing Engine**: `GET /api/pricing/settings/public`, `GET/PUT /api/pricing/settings`, `POST /api/pricing/settings/reset`, `GET /api/pricing/catalog`, `POST /api/pricing/calculate`, `GET/PUT /api/pricing/config`, `POST /api/pricing/rates/refresh`
- **Quotations & Tracking**: `GET/POST /api/quotations`, `GET/PATCH/DELETE /api/quotations/:id`, `GET /api/quotations/track/:referenceCode`, `POST /api/quotations/public/upload-reference-image`, `POST /api/quotations/public/upload-brief-doc`
- **Media & Resume Uploads**: `POST /api/uploads/signature`, `POST/DELETE /api/uploads/media`, `POST /api/uploads/resume`, `GET /uploads/*`
