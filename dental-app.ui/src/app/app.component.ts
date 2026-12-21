import { Component, OnInit } from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { PrimeNGConfig } from 'primeng/api';
import { filter } from 'rxjs';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html'
})
export class AppComponent implements OnInit {

    // Sunucuda yeni sürüm yayınlandığında indirilir ve bir sonraki sayfa geçişinde devreye girer
    private updateReady = false;

    constructor(private primengConfig: PrimeNGConfig, private swUpdate: SwUpdate, private router: Router) { }

    ngOnInit() {
        this.primengConfig.ripple = true;
        // Takvimler (randevu oluşturma, saat değiştirme, hasta formu) Türkçe ve pazartesiden başlasın
        this.primengConfig.setTranslation({
            firstDayOfWeek: 1, 
            dayNames: ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"],
            dayNamesShort: ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"],
            dayNamesMin: ["Pz", "Pt", "Sa", "Ça", "Pe", "Cu", "Ct"],
            monthNames: ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"],
            monthNamesShort: ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"],
            today: 'Bugün',
            accept: 'Evet',
            reject: 'Vazgeç',
            clear: 'Temizle',
            emptyMessage: 'Kayıt bulunamadı' 
        });

        this.watchForUpdates();
    }

    private watchForUpdates() {
        if (!this.swUpdate.isEnabled) return;

        this.swUpdate.versionUpdates
            .pipe(filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY'))
            .subscribe(() => this.updateReady = true);

        // Doldurulmakta olan bir formu kaybetmemek için sayfayı hemen yenilemiyoruz;
        // kullanıcı başka bir ekrana geçerken yeni sürümle tam yükleme yapılır.
        this.router.events
            .pipe(filter((e): e is NavigationStart => e instanceof NavigationStart))
            .subscribe(e => {
                if (this.updateReady) {
                    this.updateReady = false;
                    window.location.hash = e.url;
                    window.location.reload();
                }
            });

        // Uygulama açıkken (ör. tablette uzun süre arka planda kaldıysa) yeni sürümü yokla
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                this.swUpdate.checkForUpdate().catch(() => { /* çevrimdışıysa sessizce geç */ });
            }
        });
    }
}
