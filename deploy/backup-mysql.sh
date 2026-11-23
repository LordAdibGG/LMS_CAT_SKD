#!/usr/bin/env bash
# ==============================================================================
# AbdiPraja — Skrip Backup Otomatis Harian MySQL (Retensi 14 Hari)
# Tambahkan pada crontab root:
#   0 2 * * * /var/www/abdipraja/deploy/backup-mysql.sh >> /var/log/abdipraja-backup.log 2>&1
# ==============================================================================

set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/abdipraja}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/abdipraja-mysql}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

# Baca variabel DB dari .env aplikasi secara aman
DB_DATABASE=$(grep -E '^DB_DATABASE=' "${APP_DIR}/.env" | cut -d '=' -f2- | tr -d '"')
DB_USERNAME=$(grep -E '^DB_USERNAME=' "${APP_DIR}/.env" | cut -d '=' -f2- | tr -d '"')
DB_PASSWORD=$(grep -E '^DB_PASSWORD=' "${APP_DIR}/.env" | cut -d '=' -f2- | tr -d '"')

mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
OUT_FILE="${BACKUP_DIR}/${DB_DATABASE}_${TIMESTAMP}.sql.gz"

MYSQL_PWD="${DB_PASSWORD}" mysqldump \
    --single-transaction \
    --quick \
    --routines \
    --triggers \
    -u "${DB_USERNAME}" \
    "${DB_DATABASE}" | gzip -9 > "${OUT_FILE}"

chmod 600 "${OUT_FILE}"

# Hapus backup lebih lama dari RETENTION_DAYS hari
find "${BACKUP_DIR}" -type f -name "*.sql.gz" -mtime "+${RETENTION_DAYS}" -delete

echo "[$(date -Iseconds)] Backup berhasil: ${OUT_FILE}"
