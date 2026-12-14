#!/bin/sh

set -e

cd /var/www/html

if [ ! -f vendor/autoload.php ]; then
    echo "Installing Composer dependencies..."
    composer install --no-interaction --prefer-dist --no-progress
fi

if [ ! -f .env ]; then
    cp .env.example .env
fi

# The container always talks to the Compose service names.
sed -i \
    -e "s/^APP_ENV=.*/APP_ENV=local/" \
    -e "s/^DB_CONNECTION=.*/DB_CONNECTION=mysql/" \
    -e "s/^DB_HOST=.*/DB_HOST=mysql/" \
    -e "s/^REDIS_HOST=.*/REDIS_HOST=redis/" \
    -e "s/^REDIS_CLIENT=.*/REDIS_CLIENT=phpredis/" \
    -e "s/^MAIL_HOST=.*/MAIL_HOST=mailpit/" \
    -e "s/^APP_URL=.*/APP_URL=http:\/\/localhost:8001/" \
    .env

if grep -q '^APP_KEY=$' .env; then
    php artisan key:generate --force
fi

echo "Running database migrations..."
php artisan migrate --force

echo "Seeding the database on first boot..."
php artisan app:seed-if-empty

echo "Starting the API on port 8000..."
exec php artisan serve --host=0.0.0.0 --port=8000
