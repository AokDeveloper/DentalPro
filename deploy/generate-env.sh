#!/usr/bin/env bash
# .env dosyasini guclu, rastgele sifrelerle olusturur.
# Kullanim:  ./generate-env.sh klinik.ornek.com
set -euo pipefail
cd "$(dirname "$0")"

if [[ -f .env ]]; then
  echo ".env zaten var, uzerine yazilmadi. Yeniden olusturmak icin once silin." >&2
  exit 1
fi
DOMAIN="${1:-}"
if [[ -z "$DOMAIN" ]]; then
  read -rp "Alan adi (orn. klinik.ornek.com): " DOMAIN
fi

rand() { openssl rand -base64 120 | tr -dc 'A-Za-z0-9' | cut -c1-"$1"; }

# SQL Server sifre kurali: buyuk + kucuk harf + rakam garanti olsun
DB_PASSWORD="Db$(rand 28)9x"

umask 077
cat > .env <<ENV
DOMAIN=${DOMAIN}
DB_PASSWORD=${DB_PASSWORD}
DB_MEMORY_LIMIT_MB=1024
JWT_SECRET=$(rand 80)
CLOUDFLARE_TUNNEL_TOKEN=
ENV
echo ".env olusturuldu (sadece sizin okuyabileceginiz izinlerle)."
echo "Cloudflare tunnel token'ini aldiktan sonra .env icindeki CLOUDFLARE_TUNNEL_TOKEN satirina yapistirin."
