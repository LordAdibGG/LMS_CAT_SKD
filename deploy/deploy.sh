#!/usr/bin/env bash
# ==============================================================================
# AbdiPraja LMS & CAT CPNS — Production Deployment Script (Ubuntu VPS)
# Penggunaan: bash deploy/deploy.sh
# ==============================================================================

set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/abdipraja}"
BRANCH="${BRANCH:-main}"

echo "==> [1/8] Masuk direktori aplikasi: ${APP_DIR}"
cd "${APP_DIR}"

echo "==> [2/8] Tarik pembaruan terbaru dari Git (${BRANCH})"
git fetch origin "${BRANCH}"
git checkout "${BRANCH}"
git pull --ff-only origin "${BRANCH}"

echo "==> [3/8] Instalasi dependensi PHP production (Composer)"
composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader

echo "==> [4/8] Instalasi dependensi frontend & build aset produksi (Vite)"
npm ci --no-audit
npm run build

echo "==> [5/8] Aktifkan maintenance mode sementara & jalankan migrasi MySQL"
php artisan down --retry=30 || true

trap 'php artisan up || true' EXIT

php artisan migrate --force
php artisan storage:link || true

echo "==> [6/8] Optimasi cache Laravel production (config, route, view, event)"
php artisan optimize:clear
php artisan optimize

echo "==> [7/8] Pastikan kepemilikan & izin direktori storage/cache"
chown -R www-data:www-data storage bootstrap/cache
chmod -R ug+rwx storage bootstrap/cache

echo "==> [8/8] Restart queue worker & reload PHP-FPM, lalu aktifkan aplikasi"
php artisan queue:restart
sudo systemctl reload php8.3-fpm
php artisan up
trap - EXIT

echo "==> Verifikasi endpoint kesehatan (/up):"
curl -fsS http://127.0.0.1/up || curl -fsS -k https://127.0.0.1/up || true
echo ""
echo "Deployment AbdiPraja selesai dengan aman!"
