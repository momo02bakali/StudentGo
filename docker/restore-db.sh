#!/usr/bin/env bash
# Restores a compressed MariaDB backup produced by docker/backup-db.sh.

set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <path-to-studentgo-db-YYYYMMDD-HHMMSS.sql.gz> [--yes]" >&2
  exit 1
fi

BACKUP_FILE="$1"
AUTO_CONFIRM="${2:-}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_DIR="${COMPOSE_DIR:-$(cd "${SCRIPT_DIR}/.." && pwd)}"
COMPOSE_FILE="${COMPOSE_FILE:-${COMPOSE_DIR}/docker-compose.yml}"

if [[ ! -f "${BACKUP_FILE}" ]]; then
  echo "Error: backup file not found: ${BACKUP_FILE}" >&2
  exit 1
fi

gzip -t "${BACKUP_FILE}"

if [[ "${AUTO_CONFIRM}" != "--yes" ]]; then
  echo "WARNING: This will overwrite databases 'studentgo_auth' and 'studentgo_jobs' from:"
  echo "  ${BACKUP_FILE}"
  read -r -p "Type RESTORE to continue: " CONFIRM
  if [[ "${CONFIRM}" != "RESTORE" ]]; then
    echo "Aborted."
    exit 1
  fi
fi

echo "[$(date -u +%Y-%m-%dT%H:%M:%SZ)] Restoring MariaDB backup from ${BACKUP_FILE}..."
gunzip -c "${BACKUP_FILE}" | docker compose -f "${COMPOSE_FILE}" exec -T db sh -c \
  'exec mariadb -uroot -p"${MARIADB_ROOT_PASSWORD}"'
echo "[$(date -u +%Y-%m-%dT%H:%M:%SZ)] Restore completed."
