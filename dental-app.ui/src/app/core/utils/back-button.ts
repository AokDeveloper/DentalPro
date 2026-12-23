import { Injectable } from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router } from '@angular/router';

/** Tarayıcı geçmişine açık pencere için eklenen kaydın işareti */
const MARK = 'openLayer';

/**
 * Telefon ve tablette geri tuşu ya da kenardan geri kaydırma, açık bir pencere varken sayfadan çıkmaz, o pencereyi kapatır.
 * Pencere açıkken geçmişin sonunda aynı adresli, işaretli tek bir kayıt durur; geri tuşu yalnızca onu harcar.
 */
@Injectable({ providedIn: 'root' })
export class BackButtonService {
  private readonly enabled = window.matchMedia('(pointer: coarse)').matches;
  /** Açık pencerelerin kapatma işleri, en üstteki sonda */
  private layers: (() => void)[] = [];
  /** İşaretli kaydın adresi, kayıt yoksa null */
  private address: string | null = null;
  /** Pencere başka yoldan kapandığı için işaretli kayıt geri alınıyor */
  private leaving = false;
  private scheduled = false;
  /** Sayfa değişirken açık olan pencereler; o sayfayla birlikte giderler */
  private outgoing: (() => void)[] = [];

  constructor(private router: Router) {
    // Yakalama aşamasında dinlenir: pencereyi kapatan geri tuşunu Angular sayfa değişikliği sanmasın
    window.addEventListener('popstate', event => this.onPopState(event), true);

    router.events.subscribe(e => {
      if (e instanceof NavigationStart) {
        this.outgoing = this.layers;
        // Pencereden başka bir sayfaya geçiliyor: işaretli kaydın yerini yeni sayfa alır
        if (this.marked) router.getCurrentNavigation()!.extras.replaceUrl = true;
      } else if (e instanceof NavigationEnd || e instanceof NavigationCancel || e instanceof NavigationError) {
        if (e instanceof NavigationEnd) this.layers = this.layers.filter(layer => !this.outgoing.includes(layer));
        if (!this.marked) this.address = null;
        this.sync();
      }
    });
  }

  /** Pencere açılınca çağrılır; dönen işlev pencere kapanınca çağrılır */
  opened(close: () => void): () => void {
    if (this.enabled) {
      this.layers = [...this.layers, close];
      this.sync();
    }
    return () => {
      if (!this.layers.includes(close)) return;
      this.layers = this.layers.filter(layer => layer !== close);
      this.sync();
    };
  }

  private get marked(): boolean {
    return !!history.state?.[MARK];
  }

  private onPopState(event: PopStateEvent) {
    const consumed = this.address === location.href && !this.marked;
    this.address = null;
    if (!consumed) return;
    event.stopImmediatePropagation();
    if (this.leaving) this.leaving = false;
    else this.layers.at(-1)?.();
    this.sync(); // altta başka pencere açıksa kayıt yeniden eklenir
  }

  /** Bir pencere kapanıp yerine yenisi açılınca geçmiş hiç değişmesin diye hemen değil, bir sonraki turda bakılır */
  private sync() {
    if (this.scheduled) return;
    this.scheduled = true;
    setTimeout(() => {
      this.scheduled = false;
      if (this.leaving || this.router.getCurrentNavigation()) return;
      if (this.layers.length && !this.marked) {
        history.pushState({ ...history.state, [MARK]: true }, '');
        this.address = location.href;
      } else if (!this.layers.length && this.marked && this.address) {
        this.leaving = true;
        history.back();
      }
    });
  }
}
