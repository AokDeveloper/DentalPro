import { NgModule, isDevMode } from '@angular/core';
import { ServiceWorkerModule } from '@angular/service-worker';
import { HashLocationStrategy, LocationStrategy, registerLocaleData } from '@angular/common';
import localeTr from '@angular/common/locales/tr';
import { AppComponent } from './app.component';
import { AppRoutingModule } from './app-routing.module';
import { AppLayoutModule } from './layout/app.layout.module';

// 🌟 YENİ YÖNTEM: Modern HTTP Sağlayıcıları
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './core/interceptors/auth.interceptor'; // Dosya yolunuza göre ayarlayın

// Tarih biçimlendirmede ('tr' yereli: gün ve ay adları) her ekranda kullanılabilsin
registerLocaleData(localeTr);

@NgModule({
    declarations: [
        AppComponent
    ],
    imports: [
        AppRoutingModule,
        AppLayoutModule,
        // Arayüz dosyalarını (JS, CSS, ikon) önbelleğe alır; uygulama daha hızlı açılır.
        // API istekleri ve hasta verileri/fotoğrafları ASLA önbelleğe alınmaz (ngsw-config.json).
        ServiceWorkerModule.register('ngsw-worker.js', {
            enabled: !isDevMode(),
            registrationStrategy: 'registerWhenStable:30000'
        })
        // 🌟 DİKKAT: HttpClientModule BURADAN TAMAMEN SİLİNDİ!
    ],
    providers: [
        { provide: LocationStrategy, useClass: HashLocationStrategy },
        
        // 🌟 İŞTE SİHİR BURADA: Gümrük memurunu (Interceptor) sisteme mühürlüyoruz
        provideHttpClient(
            withInterceptors([authInterceptor])
        )
    ],
    bootstrap: [AppComponent]
})
export class AppModule { }