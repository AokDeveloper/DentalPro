# OrthoLife arayüzü

Ortodonti asistanlarının hasta, randevu ve planlayıcı işlerini yürüttüğü Angular 17 uygulaması.
Arayüz bileşenleri PrimeNG 17 ve PrimeFlex ile yazılmıştır. Uygulama iPad ve telefonda ana ekrana eklenerek (PWA) tam ekran kullanılabilir.

## Geliştirme

```bash
npm install
npm start          # http://localhost:4200, API adresi: src/environments/environment.ts
```

## Yayın derlemesi

```bash
npx ng build --configuration production   # çıktı: dist/ortholife
```

Docker imajı `deploy/web.Dockerfile` ile derlenir; Caddy hem arayüzü sunar hem `/api` isteklerini sunucuya iletir.

## Klasörler

- `src/app/core`: oturum, modeller ve ortak yardımcılar (hata mesajı, tarih, randevu saatleri)
- `src/app/features`: ekranlar (hastalar, randevular, planlayıcı, dashboard, giriş)
- `src/app/layout`: uygulama iskeleti (üst bar ve menü, telefonda alt menü, profil menüsü)
- `src/app/shared`: ortak parçalar (sayfa başlığı, boş liste, randevu durumu, satır işlemleri, silme sorusu)
- `src/styles`: tasarım değerleri (`_tokens.scss`), genel ayarlar, PrimeNG ayarları ve iskelet stilleri

## Tasarım

Renkler, köşeler ve durum renkleri `src/styles/_tokens.scss` içindeki `--ol-*` değişkenlerindedir; ekranlar renk yazmak yerine bunları kullanır.
PrimeNG temaları (`src/assets/layout/styles/theme/ortholife-{light,dark}`) PrimeNG'nin MIT lisanslı Lara temasından üretilir:
renk değiştirmek için `tools/build-theme.mjs` içindeki tabloları düzenleyip `npm run theme` çalıştırın, üretilen CSS'i elle değiştirmeyin.

Uygulamanın ilk sürümü PrimeTek'in MIT lisanslı Sakai şablonundan türetilmiştir (bkz. `LICENSE.md`).
