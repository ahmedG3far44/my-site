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
