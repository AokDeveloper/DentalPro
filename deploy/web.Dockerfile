# Angular arayuzu derlenir, Caddy ile sunulur (Caddy ayni zamanda /api icin reverse proxy)
FROM node:20-alpine AS build
WORKDIR /ui
COPY dental-app.ui/package.json dental-app.ui/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY dental-app.ui/ ./
RUN npx ng build --configuration production

FROM caddy:2-alpine
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /ui/dist/ortholife /srv
