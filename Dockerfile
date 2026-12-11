# One image for the whole app: Laravel serves the API under /api and the built
# React app for every other URL. Built for Render (Docker web service, PORT env).

# --- 1. Build the React frontend -------------------------------------------
FROM node:22-bookworm-slim AS frontend

WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# The API is called at the relative /api (same domain), so no VITE_API_URL is needed.
RUN npm run build


# --- 2. PHP application -----------------------------------------------------
# PHP 8.4+: config/database.php uses the Pdo\Mysql class, new in 8.4.
FROM php:8.4-cli-bookworm

RUN apt-get update \
    && apt-get install -y --no-install-recommends git unzip libzip-dev ca-certificates \
    && docker-php-ext-install pdo_mysql zip bcmath \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /app

# Dependencies first, so this layer is reused while only the code changes.
COPY backend/composer.json backend/composer.lock backend/
RUN cd backend && composer install --no-dev --no-scripts --no-autoloader --no-interaction --prefer-dist

COPY backend/ backend/

# The built frontend goes into public/ next to Laravel's index.php. The build
# never contains index.php or .htaccess, but make sure they are never replaced.
COPY --from=frontend /app/frontend/dist/ /tmp/dist/
RUN rm -f /tmp/dist/index.php /tmp/dist/.htaccess \
    && cp -R /tmp/dist/. backend/public/ \
    && rm -rf /tmp/dist

RUN cd backend \
    && composer install --no-dev --optimize-autoloader --no-interaction \
    && mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache

COPY start.sh ./
# Guard against Windows line endings, which would break the shebang.
RUN sed -i 's/\r$//' start.sh && chmod +x start.sh

# Production defaults; anything set in Render's environment overrides them.
ENV APP_ENV=production \
    APP_DEBUG=false \
    LOG_CHANNEL=stderr \
    SESSION_DRIVER=cookie \
    MAIL_MAILER=log

EXPOSE 8000
CMD ["./start.sh"]
