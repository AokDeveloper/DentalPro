#!/usr/bin/env bash
# Kayitli bir kullaniciyi admin yapar. Yonetici Paneli'ni yalnizca admin rolundeki kullanicilar acabilir.
# Kullanim:  ./make-admin.sh kullanici@ornek.com
set -euo pipefail
cd "$(dirname "$0")"
EMAIL="${1:-}"
[[ -n "$EMAIL" ]] || { echo "Kullanim: ./make-admin.sh kullanici@ornek.com" >&2; exit 1; }
set -a; source .env; set +a

sql() {
  docker exec dental-db /opt/mssql-tools18/bin/sqlcmd -C -b -I -h -1 -W -S localhost -U sa -P "$DB_PASSWORD" -d DentalAppDb -Q "SET NOCOUNT ON; $1"
}

# Guncellemenin hemen ardindan calistirilirsa API'nin rolleri eklemesi beklenir (en fazla 2 dakika)
for _ in $(seq 60); do
  READY=$(sql "SELECT COUNT(*) FROM AspNetRoles WHERE NormalizedName = N'ADMIN'")
  [[ "$READY" == "1" ]] && break
  sleep 2
done
[[ "$READY" == "1" ]] || { echo "Roller henuz eklenmemis. Once uygulamayi guncelleyin: git pull && docker compose up -d --build" >&2; exit 1; }

DONE=$(sql "
DECLARE @uid nvarchar(450) = (SELECT Id FROM AspNetUsers WHERE Email = N'$(sed "s/'/''/g" <<<"$EMAIL")');
DELETE FROM AspNetUserRoles WHERE UserId = @uid;
INSERT INTO AspNetUserRoles (UserId, RoleId) SELECT @uid, Id FROM AspNetRoles WHERE NormalizedName = N'ADMIN' AND @uid IS NOT NULL;
SELECT @@ROWCOUNT;")
[[ "$DONE" == "1" ]] || { echo "Bu e-postayla kayitli bir kullanici yok: $EMAIL" >&2; exit 1; }

echo "Tamam. $EMAIL artik admin. Oturumu aciksa cikis yapip yeniden girmeli."
