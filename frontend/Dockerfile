# Build context: repository root. This image is the nginx service: React build plus /api proxy.
FROM node:22-alpine AS build
WORKDIR /src
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ .
ARG VITE_COGNITO_AUTHORITY
ARG VITE_COGNITO_CLIENT_ID
ARG VITE_COGNITO_DOMAIN
ARG VITE_REDIRECT_URI
RUN npm run build

FROM nginx:1.27-alpine
COPY infra/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /src/dist /usr/share/nginx/html
# Run the whole server, not just its workers, without root.
RUN sed -i '/^user /d; s#^pid .*#pid /tmp/nginx.pid;#' /etc/nginx/nginx.conf \
  && chown -R nginx:nginx /etc/nginx/conf.d /var/cache/nginx
USER nginx
EXPOSE 80
# Sends the origin secret, because requests without it are rejected when ORIGIN_CHECK=on.
HEALTHCHECK --interval=10s --timeout=5s --retries=5 \
  CMD wget -qO /dev/null --header "X-Origin-Verify: $ORIGIN_SECRET" http://127.0.0.1/
