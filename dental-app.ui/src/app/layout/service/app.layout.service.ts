import { Injectable, signal } from '@angular/core';

// Uygulamada iki tema var: açık ve koyu. Seçim tarayıcıda hatırlanır.
export type ColorScheme = 'light' | 'dark';
const COLOR_SCHEME_KEY = 'colorScheme';
const THEME_LINK_ID = 'theme-css';
const themeFor = (scheme: ColorScheme) => `ortholife-${scheme}`;
// Telefon ve tablette durum çubuğu rengi, üst barın rengiyle aynı olsun (src/styles/_tokens.scss: --ol-chrome-bg)
const STATUS_BAR_COLOR: Record<ColorScheme, string> = { light: '#1B1F3B', dark: '#14172E' };

/** Kayıtlı tercihi okur; tercih yoksa cihazın (iPad/Windows) açık-koyu ayarına uyar. */
export function getSavedColorScheme(): ColorScheme {
    const saved = localStorage.getItem(COLOR_SCHEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Açık/koyu tema seçimi. index.html açılışta doğru tema dosyasını zaten yükler; burada aynı başlangıç değeri kullanılır. */
@Injectable({
    providedIn: 'root',
})
export class LayoutService {
    readonly colorScheme = signal<ColorScheme>(getSavedColorScheme());

    isDarkMode(): boolean {
        return this.colorScheme() === 'dark';
    }

    /** Üst bardaki ay/güneş düğmesi ve profil menüsü: açık ve koyu tema arasında geçiş yapar. */
    toggleDarkMode() {
        const from = this.colorScheme();
        const to: ColorScheme = from === 'dark' ? 'light' : 'dark';
        localStorage.setItem(COLOR_SCHEME_KEY, to);
        this.colorScheme.set(to);
        this.replaceThemeLink(themeFor(from), themeFor(to));

        const root = document.documentElement;
        root.style.colorScheme = to;
        // OrthoLife tasarım değerleri (src/styles/_tokens.scss) bu işarete göre açık veya koyu renkleri seçer
        root.setAttribute('data-color-scheme', to);
        // Tablette ana ekrandan açıldığında durum çubuğu rengi de temaya uysun
        document.querySelector('meta[name=theme-color]')?.setAttribute('content', STATUS_BAR_COLOR[to]);
    }

    /** Yeni tema dosyası yüklenene kadar eskisi kalır; böylece geçişte sayfa bir an stilsiz görünmez. */
    private replaceThemeLink(fromTheme: string, toTheme: string) {
        const current = document.getElementById(THEME_LINK_ID) as HTMLLinkElement | null;
        if (!current) return;
        const next = current.cloneNode(true) as HTMLLinkElement;
        next.id = THEME_LINK_ID + '-next';
        next.href = current.getAttribute('href')!.replace(fromTheme, toTheme);
        next.addEventListener('load', () => {
            current.remove();
            next.id = THEME_LINK_ID;
        });
        current.after(next);
    }
}
