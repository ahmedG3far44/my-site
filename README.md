# Terminal Portfolio & Admin CMS

Full-stack desktop-style **Terminal Portfolio & Admin CMS** built with **React 19**, **TailwindCSS v4**, **TypeScript**, **Express**, **Mongoose**, **Zod**, and **JWT (Access + Refresh Tokens via HTTP-only Cookies & Headers)**.

## Architecture

- **`server/`**: Express + TypeScript + Nodemon + Mongoose + Zod + JWT Auth + Cloudinary/Local Media Uploads
- **`client/`**: React 19 + Vite + TailwindCSS v4 (`@import "tailwindcss";` & `@theme`) + TipTap Rich-Text Editor + LocalStorage Theme Persistence

## Quick Start

### 1. Start the Backend (`server/`)
Ensure MongoDB is running locally (`mongodb://127.0.0.1:27017/terminal-portfolio`) or update `server/.env`.

```bash
cd server
npm install
npm run dev
```

On first launch, MongoDB is automatically seeded with rich default portfolio content and a default admin account:
- **Email**: `admin@terminal.dev`
- **Password**: `Admin@123456`

### 2. Start the Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` for the Terminal Portfolio and `http://localhost:5173/admin` for the JWT-protected Admin CMS.

## Docker Deployment Environments

### 1. Local Docker Environment (No Domain, No SSL)
Runs everything behind Nginx on `localhost`:
- **Client**: `http://localhost`
- **API**: `http://localhost/api/v1/`
- **Uploads**: `http://localhost/uploads/`

Setup env files from examples (if not already present):
```bash
cp .env.example .env
cp env/mongo.env.example env/mongo.env
cp env/server.docker.env.example env/server.docker.env
cp env/client.docker.env.example env/client.docker.env
cp env/nginx.env.example env/nginx.env
```

Start the local stack:
```bash
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build
# (or simply `docker compose up -d --build`, which defaults to local)
```

### 2. Production Docker Environment (`ahmedg3far.site` + Nginx SSL + Certbot)
Runs behind Nginx with Let's Encrypt HTTPS certificates and automatic Certbot renewal:
- **Client**: `https://ahmedg3far.site`
- **API**: `https://ahmedg3far.site/api/v1/`
- **Uploads**: `https://ahmedg3far.site/uploads/`

1. Copy the production env templates and fill in strong secrets:
   ```bash
   cp .env.prod.example .env.prod
   cp env/prod/mongo.env.example env/prod/mongo.env
   cp env/prod/server.env.example env/prod/server.env
   cp env/prod/client.env.example env/prod/client.env
   cp env/prod/nginx.env.example env/prod/nginx.env
   ```
   Ensure `COOKIE_SECURE=true` and `CLIENT_URL=https://ahmedg3far.site,https://www.ahmedg3far.site` in `env/prod/server.env`, and `CERTBOT_EMAIL` is set in `.env.prod`.

2. Point your DNS `A` record for `ahmedg3far.site` to your server IP (ports `80` and `443` open), then run the first-time SSL bootstrap:
   ```bash
   chmod +x scripts/init-letsencrypt.sh
   ./scripts/init-letsencrypt.sh
   ```

3. For subsequent deploys/updates:
   ```bash
   docker compose --env-file .env.prod -f docker-compose.yml -f docker-compose.prod.yml up -d --build
   ```

## Key Endpoints

- **Auth**: `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Bootstrap**: `GET /api/portfolio`
- **Config & Theme**: `GET /api/config`, `PUT /api/config` (Admin)
- **About**: `GET /api/about`, `PUT /api/about` (Admin)
- **Projects**: `GET /api/projects`, `POST /api/projects`, `PUT /api/projects/:id`, `PATCH /api/projects/reorder`, `DELETE /api/projects/:id`
- **Experience**: `GET /api/experiences`, `POST`, `PUT /:id`, `PATCH /reorder`, `DELETE /:id`
- **Skills**: `GET /api/skills`, `POST`, `PUT /:id`, `PATCH /reorder`, `DELETE /:id`
- **Education**: `GET /api/education`, `POST`, `PUT /:id`, `PATCH /reorder`, `DELETE /:id`
- **Testimonials**: `GET /api/testimonials`, `POST`, `PUT /:id`, `PATCH /reorder`, `DELETE /:id`
- **Contact & Inbox**: `GET /api/contact`, `PUT /api/contact`, `POST /api/contact/messages`, `GET /api/contact/messages`, `PATCH /api/contact/messages/:id/read`, `DELETE /api/contact/messages/:id`
- **Media Uploads**: `POST /api/uploads/signature`, `POST /api/uploads/media`
