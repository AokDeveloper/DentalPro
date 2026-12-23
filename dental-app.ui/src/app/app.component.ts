import { AfterViewInit, Component, NgZone, OnInit, ViewChild } from '@angular/core';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { ConfirmEventType, ConfirmationService, FilterService, PrimeNGConfig } from 'primeng/api';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { filter, take } from 'rxjs';
import { BackButtonService } from './core/utils/back-button';
import { followKeyboard } from './core/utils/keyboard';
import { mediaQuery, PHONE_QUERY } from './core/utils/media';
import { listItemMatches } from './core/utils/text';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html'
})
export class AppComponent implements OnInit, AfterViewInit {

    @ViewChild(ConfirmDialog) confirmDialog!: ConfirmDialog;
    readonly isPhone = mediaQuery(PHONE_QUERY);

    // Sunucuda yeni sürüm yayınlandığında indirilir ve bir sonraki sayfa geçişinde devreye girer
    private updateReady = false;

    constructor(
        private primengConfig: PrimeNGConfig,
        private confirmationService: ConfirmationService,
        private filterService: FilterService,
        private backButton: BackButtonService,
        private swUpdate: SwUpdate,
        private router: Router,
        private zone: NgZone
    ) { }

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
            emptyMessage: 'Kayıt bulunamadı',
            prevMonth: 'Önceki ay',
            nextMonth: 'Sonraki ay',
            chooseMonth: 'Ay seçin',
            chooseYear: 'Yıl seçin',
            chooseDate: 'Gün seçin',
            aria: {
                close: 'Kapat',
                selectAll: 'Hepsi seçili',
                unselectAll: 'Hiçbiri seçili değil',
                pageLabel: 'Sayfa {page}',
                firstPageLabel: 'İlk sayfa',
                prevPageLabel: 'Önceki sayfa',
                nextPageLabel: 'Sonraki sayfa',
                lastPageLabel: 'Son sayfa'
            }
        });

        // Telefonda seçim listeleri de pencereler gibi alttan açılır (shared/sheet) ve geri tuşuyla kapanır
        let listClosed: (() => void) | undefined;
        this.primengConfig.overlayOptions = {
            responsive: { media: PHONE_QUERY, direction: 'bottom' },
            onBeforeShow: event => listClosed = this.backButton.opened(() => event?.overlay?.click()), // listenin dışına dokunmuş gibi
            onBeforeHide: () => listClosed?.(),
            onAnimationDone: event => { if (event?.toState === 'void') this.unlockScroll(); }
        };
        this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => this.unlockScroll());

        this.filterService.register('contains', listItemMatches);

        // Safari'de adres çubuğu küçülürken de saniyede onlarca kez haber gelir; ekran her birinde yeniden hesaplanmasın
        this.zone.runOutsideAngular(followKeyboard);
        this.watchForUpdates();
    }

    ngAfterViewInit() {
        // Geri tuşu onay sorusunda "Vazgeç" gibi çalışır
        this.confirmationService.requireConfirmation$.subscribe(() => {
            const closed = this.backButton.opened(() => this.confirmDialog.hide(ConfirmEventType.CANCEL));
            this.confirmDialog.onHide.pipe(take(1)).subscribe(closed);
        });
    }

    /** PrimeNG alttan açılan listede seçim yapılınca sayfanın kaydırma kilidini açmaz; açık pencere kalmadıysa burada açılır */
    private unlockScroll() {
        if (!document.querySelector('.p-dialog-mask')) document.body.classList.remove('p-overflow-hidden');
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
