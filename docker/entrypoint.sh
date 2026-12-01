#!/usr/bin/env bash
set -e

PORT="${PORT:-8000}"

# Dynamically bind Apache to the PaaS-assigned PORT (idempotent across restarts)
sed -ri "s/^Listen [0-9]+/Listen ${PORT}/g" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:[0-9]+>/<VirtualHost *:${PORT}>/g" /etc/apache2/sites-available/000-default.conf

# Ensure runtime writable directories & public storage symlink exist
mkdir -p /var/www/html/storage/app/public \
    /var/www/html/storage/framework/cache \
    /var/www/html/storage/framework/sessions \
    /var/www/html/storage/framework/views \
    /var/www/html/storage/logs \
    /var/www/html/bootstrap/cache

if [ ! -L /var/www/html/public/storage ]; then
    php artisan storage:link || true
fi

# Refresh caches using runtime environment variables
php artisan optimize:clear || true
php artisan config:cache || true
php artisan route:cache || true
php artisan view:cache || true

# Run database migrations automatically when enabled (default: true)
if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
    echo "[FitForge] Running database migrations..."
    php artisan migrate --force || echo "[FitForge] Warning: migrations failed or database not reachable yet."
fi

# Optionally seed initial demo/admin data once if explicitly enabled
if [ "${RUN_SEED:-false}" = "true" ]; then
    echo "[FitForge] Running database seeder..."
    php artisan db:seed --force || echo "[FitForge] Warning: seeder failed or already seeded."
fi

# Ensure Apache (www-data) owns any cache, compiled view, or log files created at boot
chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache

exec "$@"
