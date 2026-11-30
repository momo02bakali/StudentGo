# ============================================================================
# StudentGo Frontend Service — Multi-stage Stateless Container
# ============================================================================
FROM node:22.14.0-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.27.4-alpine
ENV AUTH_SERVICE_URL=http://auth-service:8091
ENV JOBS_SERVICE_URL=http://jobs-service:8092

COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
