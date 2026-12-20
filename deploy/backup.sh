#!/usr/bin/env bash
# DentalPro gunluk yedek: SQL Server veritabani + hasta fotograflari.
# Yedekler deploy/backups altina yazilir, KEEP_DAYS gunden eskiler silinir.
# Cron ornegi (her gece 03:00):  0 3 * * * /home/<kullanici>/DentalPro/deploy/backup.sh >> /home/<kullanici>/dentalpro-backup.log 2>&1
set -euo pipefail
cd "$(dirname "$0")"
set -a; source .env; set +a

KEEP_DAYS="${KEEP_DAYS:-14}"
STAMP="$(date +%Y%m%d-%H%M)"
DEST="backups/$STAMP"
mkdir -p "$DEST"

echo "[$(date)] Veritabani yedekleniyor..."
docker exec dental-db mkdir -p /var/opt/mssql/backup
docker exec dental-db /opt/mssql-tools18/bin/sqlcmd -C -b -S localhost -U sa -P "$DB_PASSWORD" \
  -Q "BACKUP DATABASE [DentalAppDb] TO DISK = N'/var/opt/mssql/backup/DentalAppDb.bak' WITH INIT, CHECKSUM"
docker cp dental-db:/var/opt/mssql/backup/DentalAppDb.bak "$DEST/DentalAppDb.bak"
gzip "$DEST/DentalAppDb.bak"   # Express surumu sikistirmali yedek desteklemiyor, burada sikistiriyoruz
docker exec dental-db rm -f /var/opt/mssql/backup/DentalAppDb.bak

echo "[$(date)] Fotograflar yedekleniyor..."
docker run --rm --volumes-from dental-api -v "$PWD/$DEST:/backup" alpine \
  tar czf /backup/uploads.tar.gz -C /data/uploads .

find backups -mindepth 1 -maxdepth 1 -type d -mtime +"$KEEP_DAYS" -exec rm -rf {} +
echo "[$(date)] Yedek tamam: $DEST ($(du -sh "$DEST" | cut -f1))"
