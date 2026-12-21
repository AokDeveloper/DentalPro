import { Injectable, effect, signal } from '@angular/core';
import { Subject } from 'rxjs';

export interface AppConfig {
    inputStyle: string;
    colorScheme: string;
    theme: string;
    ripple: boolean;
    menuMode: string;
    scale: number;
}

interface LayoutState {
    staticMenuDesktopInactive: boolean;
    overlayMenuActive: boolean;
    profileSidebarVisible: boolean;
    staticMenuMobileActive: boolean;
    menuHoverActive: boolean;
}

// Uygulamada sadece iki tema var: açık ve koyu (dark mode). Seçim tarayıcıda hatırlanır.
export type ColorScheme = 'light' | 'dark';
const COLOR_SCHEME_KEY = 'colorScheme';
const themeFor = (scheme: ColorScheme) => `ortholife-${scheme}`;
// Telefon ve tablette durum çubuğu rengi, üst barın rengiyle aynı olsun
const STATUS_BAR_COLOR: Record<ColorScheme, string> = { light: '#ffffff', dark: '#181C36' };

/** Kayıtlı tercihi okur; tercih yoksa cihazın (iPad/Windows) açık-koyu ayarına uyar. */
export function getSavedColorScheme(): ColorScheme {
    const saved = localStorage.getItem(COLOR_SCHEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

@Injectable({
    providedIn: 'root',
})
export class LayoutService {
    // index.html açılışta doğru tema dosyasını zaten yükler; burada aynı başlangıç değeri kullanılır
    private initialScheme = getSavedColorScheme();

    _config: AppConfig = {
        ripple: false,
        inputStyle: 'outlined',
        menuMode: 'static',
        colorScheme: this.initialScheme,
        theme: themeFor(this.initialScheme),
        scale: 14,
    };

    config = signal<AppConfig>(this._config);

    state: LayoutState = {
        staticMenuDesktopInactive: false,
        overlayMenuActive: false,
        profileSidebarVisible: false,
        staticMenuMobileActive: false,
        menuHoverActive: false,
    };

    private configUpdate = new Subject<AppConfig>();

    private overlayOpen = new Subject<any>();

    configUpdate$ = this.configUpdate.asObservable();

    overlayOpen$ = this.overlayOpen.asObservable();

    constructor() {
        effect(() => {
            const config = this.config();
            if (this.updateStyle(config)) {
                this.changeTheme();
            }
            this.changeScale(config.scale);
            this.onConfigUpdate();
        });
    }

    updateStyle(config: AppConfig) {
        return (
            config.theme !== this._config.theme ||
            config.colorScheme !== this._config.colorScheme
        );
    }

    onMenuToggle() {
        if (this.isOverlay()) {
            this.state.overlayMenuActive = !this.state.overlayMenuActive;
            if (this.state.overlayMenuActive) {
                this.overlayOpen.next(null);
            }
        }

        if (this.isDesktop()) {
            this.state.staticMenuDesktopInactive =
                !this.state.staticMenuDesktopInactive;
        } else {
            this.state.staticMenuMobileActive =
                !this.state.staticMenuMobileActive;

            if (this.state.staticMenuMobileActive) {
                this.overlayOpen.next(null);
            }
        }
    }

    showProfileSidebar() {
        this.state.profileSidebarVisible = !this.state.profileSidebarVisible;
        if (this.state.profileSidebarVisible) {
            this.overlayOpen.next(null);
        }
    }

    isDarkMode(): boolean {
        return this.config().colorScheme === 'dark';
    }

    /** Üst bardaki ay/güneş düğmesi: açık ve koyu tema arasında geçiş yapar. */
    toggleDarkMode() {
        const scheme: ColorScheme = this.isDarkMode() ? 'light' : 'dark';
        localStorage.setItem(COLOR_SCHEME_KEY, scheme);
        this.config.update((config) => ({ ...config, colorScheme: scheme, theme: themeFor(scheme) }));
        // Tablette ana ekrandan açıldığında durum çubuğu rengi de temaya uysun
        document.querySelector('meta[name=theme-color]')?.setAttribute('content', STATUS_BAR_COLOR[scheme]);
        document.documentElement.style.colorScheme = scheme;
        // OrthoLife tasarım değerleri (src/styles/_tokens.scss) bu işarete göre açık veya koyu renkleri seçer
        document.documentElement.setAttribute('data-color-scheme', scheme);
    }

    isOverlay() {
        return this.config().menuMode === 'overlay';
    }

    isDesktop() {
        return window.innerWidth > 991;
    }

    isMobile() {
        return !this.isDesktop();
    }

    onConfigUpdate() {
        this._config = { ...this.config() };
        this.configUpdate.next(this.config());
    }

    changeTheme() {
        const config = this.config();
        const themeLink = <HTMLLinkElement>document.getElementById('theme-css');
        const themeLinkHref = themeLink.getAttribute('href')!;
        const newHref = themeLinkHref
            .split('/')
            .map((el) =>
                el == this._config.theme
                    ? (el = config.theme)
                    : el == `theme-${this._config.colorScheme}`
                    ? (el = `theme-${config.colorScheme}`)
                    : el
            )
            .join('/');

        this.replaceThemeLink(newHref);
    }
    replaceThemeLink(href: string) {
        const id = 'theme-css';
        let themeLink = <HTMLLinkElement>document.getElementById(id);
        const cloneLinkElement = <HTMLLinkElement>themeLink.cloneNode(true);

        cloneLinkElement.setAttribute('href', href);
        cloneLinkElement.setAttribute('id', id + '-clone');

        themeLink.parentNode!.insertBefore(
            cloneLinkElement,
            themeLink.nextSibling
        );
        cloneLinkElement.addEventListener('load', () => {
            themeLink.remove();
            cloneLinkElement.setAttribute('id', id);
        });
    }

    changeScale(value: number) {
        document.documentElement.style.fontSize = `${value}px`;
    }
}
