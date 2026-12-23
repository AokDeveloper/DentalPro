#!/usr/bin/env bash
# Kullanici olusturur, onu bir doktor kaydina baglar (hasta listesi icin gerekli), onaylar ve admin yapar.
# Ilk kullanici icindir; sonrakiler giris ekranindan kaydolur ve Yonetici Paneli'nden onaylanir.
# Kullanim:  ./create-admin.sh
set -euo pipefail
cd "$(dirname "$0")"
set -a; source .env; set +a

read -rp "Doktor adi: " FIRST
read -rp "Doktor soyadi: " LAST
read -rp "Doktor telefonu (10 hane): " PHONE
[[ "${PHONE//[^0-9]/}" =~ ^(0*90)?0?([1-9][0-9]{9})$ ]] || { echo "Telefon 10 haneli olmali, or. 5XX XXX XX XX" >&2; exit 1; }
PHONE="${BASH_REMATCH[2]}"
PHONE="(${PHONE:0:3}) ${PHONE:3:3} ${PHONE:6:2} ${PHONE:8:2}"   # uygulamanin sakladigi bicim
read -rp "Giris e-postasi: " EMAIL
read -rsp "Giris sifresi (en az 6 karakter): " PASS; echo

json() { python3 -c 'import json,sys; print(json.dumps(dict(zip(sys.argv[1::2], sys.argv[2::2]))))' "$@"; }
sql_escape() { printf "%s" "$1" | sed "s/'/''/g"; }

echo "Kullanici olusturuluyor..."
RESP=$(curl -s -w '\n%{http_code}' -X POST http://127.0.0.1:8080/api/auth/register \
  -H 'Content-Type: application/json' \
  -d "$(json fullName "$FIRST $LAST" email "$EMAIL" password "$PASS")" || true)
CODE=$(tail -n1 <<<"$RESP")
if [[ "$CODE" != "200" ]]; then
  echo "Kayit basarisiz (HTTP $CODE): $(head -n -1 <<<"$RESP")" >&2
  exit 1
fi

echo "Doktor kaydi baglaniyor..."
docker exec dental-db /opt/mssql-tools18/bin/sqlcmd -C -b -I -S localhost -U sa -P "$DB_PASSWORD" -d DentalAppDb -Q "
SET NOCOUNT ON;
DECLARE @uid nvarchar(450) = (SELECT Id FROM AspNetUsers WHERE Email = N'$(sql_escape "$EMAIL")');
INSERT INTO Doctors (Id, FirstName, LastName, PhoneNumber, AppUserId, CreatedOn, IsDeleted)
VALUES (NEWID(), N'$(sql_escape "$FIRST")', N'$(sql_escape "$LAST")', N'$PHONE', @uid, GETUTCDATE(), 0);
UPDATE AspNetUsers SET IsApproved = 1 WHERE Id = @uid;"

./make-admin.sh "$EMAIL"
echo "$EMAIL ile giris yapabilirsiniz."
