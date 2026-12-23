# DentalPro'yu kendi bilgisayarında yayımlama

Bu klasör, DentalPro'yu eski bir notebook gibi tek bir makinede, internete açık ve
HTTPS'li şekilde çalıştırmak için gereken her şeyi içerir.

```
İnternet ──HTTPS──> Cloudflare ──(tünel)──> tunnel ──> web (Caddy) ──/api──> api (.NET 8) ──> db (SQL Server Express)
                                                         └── Angular arayüzü          └── /data/uploads (hasta fotoğrafları)
```

| Servis | Ne işe yarar | Yaklaşık RAM |
|---|---|---|
| `db` | SQL Server 2022 Express (ücretsiz, 10 GB sınırı) | 600 MB – 1 GB |
| `api` | DentalApp Web API | ~130 MB |
| `web` | Caddy: Angular arayüzünü sunar, `/api` isteklerini API'ye iletir | ~12 MB |
| `tunnel` | Cloudflare Tunnel: modemde port açmadan siteyi internete açar | ~20 MB |

Toplam ~1–1,3 GB RAM. **En az 4 GB RAM'li, 64 bit (x86-64) işlemcili** bir makine önerilir.

> Yayında hasta fotoğrafları MinIO yerine sunucunun diskinde saklanır (`Storage__Provider=Local`).
> MinIO resmi Docker imajlarını yayımlamayı bıraktı; tek makinelik kurulumda ayrı bir depolama
> servisine gerek de yok. Fotoğraflar yalnızca API'nin ürettiği, 1 saat geçerli imzalı adreslerle açılır.

## 1. Sunucuyu hazırla (Ubuntu Server 26.04 LTS)

Kurulumdan sonra notebook'ta:

```bash
sudo apt update && sudo apt full-upgrade -y
sudo apt install -y unattended-upgrades git
sudo dpkg-reconfigure -plow unattended-upgrades      # otomatik güvenlik güncellemeleri

# Kapak kapanınca uyumasın
sudo sed -i 's/^#\?HandleLidSwitch=.*/HandleLidSwitch=ignore/; s/^#\?HandleLidSwitchExternalPower=.*/HandleLidSwitchExternalPower=ignore/' /etc/systemd/logind.conf
sudo systemctl restart systemd-logind

# Docker
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER    # sonra oturumu kapatıp açın

# Güvenlik duvarı: dışarıdan sadece SSH (site, tünel üzerinden açılır)
sudo ufw allow OpenSSH && sudo ufw enable
```

BIOS'ta varsa **"Restore on AC power loss / Power on after power failure"** ayarını açın,
elektrik kesilip gelince notebook kendiliğinden açılsın.

## 2. Uygulamayı çalıştır

```bash
git clone https://github.com/AokDeveloper/DentalPro.git
cd DentalPro/deploy
./generate-env.sh klinik.ornek.com      # .env dosyasını güçlü rastgele şifrelerle oluşturur
docker compose up -d --build            # ilk derleme 5-15 dakika sürebilir
docker compose ps                       # hepsi "Up" olmalı
curl -I http://127.0.0.1:8080           # 200 dönmeli
```

API ilk açılışta veritabanını ve tabloları kendisi oluşturur (EF Core migration).

**İlk kullanıcı ve doktor kaydı:** Hasta listesi için kullanıcının bir doktor kaydına bağlı olması gerekir.
Bu betik ilk kullanıcıyı oluşturur, doktor kaydına bağlar, onaylar ve admin yapar:

```bash
./create-admin.sh
./add-supervisor.sh "Ad Soyad"     # hasta kaydında seçilecek sorumlu kişiler
```

Sonraki kullanıcılar giriş ekranındaki **Kayıt olun** bağlantısıyla kendileri kaydolur. **Yönetici Paneli → Kullanıcılar**
bölümünde **Kaydı tamamla** ile doktor bilgileri girilene kadar giriş yapamazlar. Şifresini unutan kullanıcıya aynı
bölümdeki **Şifre sıfırla** ile yeni şifre verilir.

**Roller:** Yönetici Paneli'ni yalnızca `admin` rolündeki kullanıcılar açabilir. Kaydı panelden tamamlanan herkes `doctor`
rolünü alır ve panel dışındaki bütün ekranları kullanır. Rolden bağımsız olarak herkes yalnızca kendi hastalarını ve
randevularını görür. Kayıtlı bir kullanıcıyı admin yapmak için:

```bash
./make-admin.sh kullanici@ornek.com
```

Kendi şifresini unutan adminin şifresini başka bir admin sıfırlar. Başka admin yoksa bu betikle birini admin yapın.

## 3. Sunucuyu ev ağından ayır

Sunucu ele geçirilse bile evdeki diğer cihazlara ulaşılamaması için iki katman:

1. **Modem:** Notebook'u modemin misafir ağına bağlayın (misafir ağı cihazları ana ağı göremez).
   Modemde **UPnP'yi kapatın** ve **port yönlendirme yapmayın**.
2. **Sunucu:** Sunucunun ve konteynerlerin ev ağındaki adreslere (10.x, 192.168.x, 169.254.x,
   multicast, IPv6 fc00::/7) bağlanmasını engelleyen kurallar. İnternet, modeme DNS/DHCP, Docker'ın
   kendi ağı, Tailscale ve gelen bağlantılara verilen cevaplar (SSH) çalışmaya devam eder.

```bash
sudo ./harden-network.sh install    # uygular ve her açılışta otomatik uygular
sudo ./harden-network.sh status     # kurallar ve engellenen bağlantı sayıları
sudo ./harden-network.sh remove     # kaldırır
```
Engellenen denemeler `sudo journalctl -k | grep DENTALPRO-LAN-BLOCK` ile görülebilir.

**Uzaktan yönetim (Tailscale):** Notebook misafir ağındayken bilgisayarınızdan doğrudan SSH yapamazsınız.
Notebook'a ve bilgisayarınıza Tailscale kurup SSH'ı onun verdiği `100.x.x.x` adresiyle yapın:

```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
```

## 4. İnternete aç (Cloudflare Tunnel)

1. Alan adını Cloudflare'e ekleyin (ücretsiz plan yeterli).
2. Cloudflare panelinde **Zero Trust → Networks → Tunnels → Create a tunnel → Cloudflared** seçin.
3. Verilen token'ı `.env` içindeki `CLOUDFLARE_TUNNEL_TOKEN=` satırına yapıştırın.
4. Tünelin **Public Hostname** ayarı: alan adınız → Service `HTTP` → `web:80`.
5. Tüneli başlatın: `docker compose --profile tunnel up -d`

## 5. Yedekleme

`./backup.sh` veritabanını ve fotoğrafları `deploy/backups/<tarih>` altına alır, 14 günden eskileri siler.
Her gece 03:00'te çalışması için `crontab -e` ile şu satırı ekleyin:

```
0 3 * * * /home/KULLANICI/DentalPro/deploy/backup.sh >> /home/KULLANICI/dentalpro-backup.log 2>&1
```

Yedeklerin bir kopyasını mutlaka **başka bir yerde** (harici disk, bulut) tutun; notebook'un diski bozulursa
aynı diskteki yedek de gider.

**Geri yükleme:**

```bash
gunzip -k backups/<tarih>/DentalAppDb.bak.gz
docker cp backups/<tarih>/DentalAppDb.bak dental-db:/var/opt/mssql/backup/restore.bak
source .env && docker exec dental-db /opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P "$DB_PASSWORD" \
  -Q "RESTORE DATABASE [DentalAppDb] FROM DISK='/var/opt/mssql/backup/restore.bak' WITH REPLACE"
docker run --rm --volumes-from dental-api -v "$PWD/backups/<tarih>:/b" alpine tar xzf /b/uploads.tar.gz -C /data/uploads
```

## Günlük kullanım

| İş | Komut |
|---|---|
| Durum | `docker compose ps` |
| API logları | `docker compose logs -f api` |
| Yeni sürümü yayımla | `git pull && docker compose up -d --build` |
| Durdur / başlat | `docker compose stop` / `docker compose --profile tunnel up -d` |
| Kaynak kullanımı | `docker stats` |

Servisler `restart: unless-stopped` ile tanımlı: bilgisayar yeniden başlayınca kendiliğinden açılır.
