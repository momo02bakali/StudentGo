#!/usr/bin/env bash
# Automated compressed MariaDB backup for StudentGo (studentgo_auth + studentgo_jobs).
# Intended to run on the Docker Compose host (manually or via cron).

set -euo pipefail
umask 077

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_DIR="${COMPOSE_DIR:-$(cd "${SCRIPT_DIR}/.." && pwd)}"
COMPOSE_FILE="${COMPOSE_FILE:-${COMPOSE_DIR}/docker-compose.yml}"
BACKUP_DIR="${BACKUP_DIR:-${HOME}/backups/studentgo}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

mkdir -p "${BACKUP_DIR}"

TIMESTAMP="$(date -u +%Y%m%d-%H%M%S)"
TARGET_FILE="${BACKUP_DIR}/studentgo-db-${TIMESTAMP}.sql.gz"
TMP_FILE="${TARGET_FILE}.tmp"

trap 'rm -f "${TMP_FILE}"' EXIT

echo "[$(date -u +%Y-%m-%dT%H:%M:%SZ)] Starting MariaDB backup..."

docker compose -f "${COMPOSE_FILE}" exec -T db sh -c \
  'exec mariadb-dump -uroot -p"${MARIADB_ROOT_PASSWORD}" --single-transaction --quick --routines --triggers --databases studentgo_auth studentgo_jobs' \
  | gzip -9 > "${TMP_FILE}"

gzip -t "${TMP_FILE}"
mv "${TMP_FILE}" "${TARGET_FILE}"

SIZE_BYTES="$(wc -c < "${TARGET_FILE}")"
echo "[$(date -u +%Y-%m-%dT%H:%M:%SZ)] Backup saved: ${TARGET_FILE} (${SIZE_BYTES} bytes)"

if [[ "${RETENTION_DAYS}" =~ ^[0-9]+$ ]] && [[ "${RETENTION_DAYS}" -gt 0 ]]; then
  find "${BACKUP_DIR}" -maxdepth 1 -type f -name 'studentgo-db-*.sql.gz' -mtime +"${RETENTION_DAYS}" -delete
  echo "[$(date -u +%Y-%m-%dT%H:%M:%SZ)] Pruned backups older than ${RETENTION_DAYS} days."
fi
