#!/bin/sh
# Container start-up (see Dockerfile): prepare the database, then serve the app.
set -e

cd "$(dirname "$0")/backend"

# Laravel needs an application key to encrypt cookies. Set APP_KEY in Render
# (generate one with `php artisan key:generate --show`); a temporary key only
# keeps the site working until the next restart.
if [ -z "$APP_KEY" ]; then
    echo "WARNING: APP_KEY is not set. Using a temporary key; set APP_KEY in the environment." >&2
    APP_KEY="$(php artisan key:generate --show --no-interaction)"
    export APP_KEY
fi

php artisan config:clear
php artisan migrate --force
# Safe to repeat: the seeders only add what is missing.
php artisan db:seed --force

# PHP's built-in server, from public/: existing files (the React build) are
# served directly, everything else goes to Laravel through the router script
# that `php artisan serve` uses. Several workers so one slow request does not
# block the others.
export PHP_CLI_SERVER_WORKERS="${PHP_CLI_SERVER_WORKERS:-4}"
cd public
exec php -S "0.0.0.0:${PORT:-8000}" ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php
