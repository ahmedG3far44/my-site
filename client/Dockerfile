# ==============================================================================
# Stage 1: Build React 19 + Vite + TailwindCSS v4 Bundle
# ==============================================================================
FROM node:22-alpine AS builder

WORKDIR /app

# Vite build-time environment variables passed from docker-compose.yml / .env
ARG VITE_API_URL=/api/v1
ARG VITE_CLOUDINARY_CLOUD_NAME=
ARG VITE_CLOUDINARY_UPLOAD_PRESET=

ENV VITE_API_URL=${VITE_API_URL}
ENV VITE_CLOUDINARY_CLOUD_NAME=${VITE_CLOUDINARY_CLOUD_NAME}
ENV VITE_CLOUDINARY_UPLOAD_PRESET=${VITE_CLOUDINARY_UPLOAD_PRESET}

COPY package*.json ./
RUN npm ci

COPY index.html ./
COPY tsconfig*.json ./
COPY vite.config.ts ./
COPY src ./src

RUN npm run build

# ==============================================================================
# Stage 2: Serve React SPA with Lightweight Nginx
# ==============================================================================
FROM nginx:1.27-alpine AS runner

# Remove default nginx config and add SPA-ready config
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:80/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
