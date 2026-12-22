import { NgModule, isDevMode } from '@angular/core';
import { ServiceWorkerModule } from '@angular/service-worker';
import { HashLocationStrategy, LocationStrategy, registerLocaleData } from '@angular/common';
import localeTr from '@angular/common/locales/tr';
import { AppComponent } from './app.component';
import { AppRoutingModule } from './app-routing.module';
import { AppLayoutModule } from './layout/app.layout.module';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { connectionInterceptor } from './core/interceptors/connection.interceptor';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

// Tarih biçimlendirmede ('tr' yereli: gün ve ay adları) her ekranda kullanılabilsin
registerLocaleData(localeTr);

@NgModule({
    declarations: [
        AppComponent
    ],
    imports: [
        AppRoutingModule,
        AppLayoutModule,
        // Bildirimler ve onay soruları tüm ekranlarda tek yerden gösterilir (app.component.html)
        ToastModule,
        ConfirmDialogModule,
        // Arayüz dosyalarını (JS, CSS, ikon) önbelleğe alır; uygulama daha hızlı açılır.
        // API istekleri ve hasta verileri/fotoğrafları ASLA önbelleğe alınmaz (ngsw-config.json).
        ServiceWorkerModule.register('ngsw-worker.js', {
            enabled: !isDevMode(),
            registrationStrategy: 'registerWhenStable:30000'
        })
    ],
    providers: [
        { provide: LocationStrategy, useClass: HashLocationStrategy },
        MessageService,
        ConfirmationService,
        // Kopan okuma isteklerini yeniden dener; her API isteğine oturum anahtarını ekler, oturum düşerse girişe yönlendirir
        provideHttpClient(withInterceptors([connectionInterceptor, authInterceptor]))
    ],
    bootstrap: [AppComponent]
})
export class AppModule { }