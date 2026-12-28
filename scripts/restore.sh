#!/usr/bin/env bash
set -Eeuo pipefail

if [[ $# -lt 1 ]]; then
  echo "Kullanım: scripts/restore.sh <şifreli-yedek.dump.gpg>"
  exit 2
fi

encrypted=$1
if [[ ! -f "${encrypted}" ]]; then
  echo "Yedek dosyası bulunamadı: ${encrypted}"
  exit 2
fi

read -r -p "Uygulamayı durdurup veritabanını geri yükleyeceğim. Devam edilsin mi? (evet/hayir): " answer
if [[ "${answer}" != "evet" ]]; then
  echo "İşlem iptal edildi."
  exit 0
fi

docker compose -f docker-compose.prod.yml --env-file .env.production stop app
gpg --decrypt "${encrypted}" |
  docker compose -f docker-compose.prod.yml --env-file .env.production \
    exec -T postgres pg_restore --clean --if-exists --no-owner --no-acl \
      --username=finasist_migration --dbname=finasist
docker compose -f docker-compose.prod.yml --env-file .env.production start app
