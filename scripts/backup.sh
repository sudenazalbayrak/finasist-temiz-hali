#!/usr/bin/env bash
set -Eeuo pipefail

if [[ $# -lt 1 ]]; then
  echo "Kullanım: scripts/backup.sh <GPG alıcı anahtarı veya gpg kullanıcısı>"
  exit 2
fi

recipient=$1
backup_dir=${BACKUP_DIR:-/var/backups/finasist}
timestamp=$(date -u +%Y%m%dT%H%M%SZ)
archive="${backup_dir}/finasist-${timestamp}.dump"
encrypted="${archive}.gpg"

mkdir -p "${backup_dir}"
chmod 700 "${backup_dir}"

docker compose -f docker-compose.prod.yml --env-file .env.production \
  exec -T postgres pg_dump --format=custom --no-owner --no-acl -U finasist_migration -d finasist |
  gpg --encrypt --cipher-algo AES256 --recipient "${recipient}" --output "${encrypted}"

chmod 600 "${encrypted}"
find "${backup_dir}" -type f -name 'finasist-*.dump.gpg' -mtime +30 -delete
echo "${encrypted}"
