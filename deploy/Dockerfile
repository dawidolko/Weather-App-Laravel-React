# Dockerfile: the public demo of the Weather App: nginx on port 3000 and PHP-FPM behind it, as www-data. Built on the
# server by deploy/release.sh, with the root of the repository as the context. The first stage is the same, line for
# line, in every Laravel demo of the owner, so the server keeps it once. SQLite, mbstring and the other extensions the
# app needs are already in the PHP image; OPcache is compiled only when an older image comes without it.
# What stays out of the image is listed in Dockerfile.dockerignore.
FROM php:8.4-fpm-alpine AS base
RUN apk add --no-cache nginx \
    && { php -m | grep -q OPcache || docker-php-ext-install opcache; } \
    && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
WORKDIR /var/www/html

FROM composer:2 AS packages
WORKDIR /app
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-progress --ignore-platform-reqs
COPY backend .
RUN composer dump-autoload --no-dev --no-scripts --optimize --ignore-platform-reqs

FROM node:26-alpine@sha256:c6ad9e9c1d80f6eb607c26b4b0a132ff7a2344fad1c78ea3baa2a7d4c8de6d94 AS pages
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY frontend .
RUN VITE_DEMO=true NODE_OPTIONS=--max-old-space-size=1536 npm run build

FROM base
COPY backend .
COPY --from=packages /app/vendor vendor
COPY --from=pages /app/dist public
COPY deploy/php.ini /usr/local/etc/php/conf.d/99-demo.ini
COPY deploy/php-fpm.conf /usr/local/etc/php-fpm.d/zz-demo.conf
COPY deploy/nginx.conf /etc/nginx/demo.conf
COPY deploy/nginx-headers.conf /etc/nginx/demo-headers.conf
COPY --chmod=755 deploy/start.sh /usr/local/bin/start-demo
RUN mkdir -p /data storage/logs storage/framework/sessions storage/framework/views storage/framework/cache/data bootstrap/cache resources/spa \
    && mv public/index.html resources/spa/index.html \
    && php artisan package:discover \
    && chown -R www-data:www-data /data storage bootstrap/cache

USER www-data
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --retries=3 --start-period=90s CMD wget -q -O /dev/null http://127.0.0.1:3000/up
CMD ["start-demo"]
