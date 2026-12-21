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
- `src/app/layout`: uygulama iskeleti (üst bar, menü)

Uygulama iskeleti PrimeTek'in MIT lisanslı Sakai şablonundan türetilmiştir (bkz. `LICENSE.md`).
