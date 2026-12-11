# Imagen de producción de la aplicación web (Next.js, salida standalone).
# Se usa desde el despliegue de demostración del backend
# (amlsoidc/deploy/demo/docker-compose.yml).
#
# Las variables NEXT_PUBLIC_* se compilan dentro del bundle en el build: se
# pasan como build args y cambiar una exige reconstruir la imagen. Nunca
# contienen secretos (R-01).

# ---------- deps ----------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---------- build ----------
FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# URL de la API vista desde el navegador. Relativa (/api/v1) cuando la UI y la
# API comparten dominio detrás del mismo proxy.
ARG NEXT_PUBLIC_API_URL=/api/v1
ARG NEXT_PUBLIC_SUPPORT_WHATSAPP=
ARG NEXT_PUBLIC_HUB_ADDRESS=
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_SUPPORT_WHATSAPP=$NEXT_PUBLIC_SUPPORT_WHATSAPP \
    NEXT_PUBLIC_HUB_ADDRESS=$NEXT_PUBLIC_HUB_ADDRESS \
    NEXT_TELEMETRY_DISABLED=1
# Requiere salida a internet: layout.tsx descarga Inter y JetBrains Mono de
# Google Fonts durante el build.
RUN npm run build

# ---------- runtime ----------
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
# API_URL (URL de la API vista desde el servidor de Next, R-40) se define en
# tiempo de ejecución, p. ej. http://api:3000/api/v1 dentro de la red de Docker.
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/" >/dev/null || exit 1
CMD ["node", "server.js"]
