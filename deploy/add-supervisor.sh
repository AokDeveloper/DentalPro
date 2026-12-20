#!/usr/bin/env bash
# Hasta kaydinda secilen "sorumlu" listesine kisi ekler.
# Kullanim:  ./add-supervisor.sh "Ad Soyad"
set -euo pipefail
cd "$(dirname "$0")"
set -a; source .env; set +a

NAME="${1:-}"
[[ -z "$NAME" ]] && read -rp "Sorumlu ad soyad: " NAME
ESCAPED=$(printf "%s" "$NAME" | sed "s/'/''/g")

docker exec dental-db /opt/mssql-tools18/bin/sqlcmd -C -b -S localhost -U sa -P "$DB_PASSWORD" -d DentalAppDb -Q "
SET NOCOUNT ON;
INSERT INTO Supervisors (Id, FullName, CreatedOn, IsDeleted) VALUES (NEWID(), N'$ESCAPED', GETUTCDATE(), 0);"
echo "Eklendi: $NAME"
