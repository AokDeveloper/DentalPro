import { Component } from '@angular/core';

/**
 * OrthoLife logosu: gülümseme biçiminde ark teli ve üç braket, yanında "OrthoLife" yazısı.
 * "i" harfinin noktası ortadaki braketle aynı mavi küçük bir brakettir.
 * Boyutu üst öğenin yazı boyutundan alır (font-size); her zaman koyu zemin (üst bar, giriş ekranı) üstünde kullanılır.
 * Aynı çizim src/assets/brand/ortholife-icon.svg ve uygulama simgelerinde de var.
 */
@Component({
  selector: 'ol-logo',
  standalone: true,
  template: `
    <svg class="mark" viewBox="0 0 32 32" fill="none" aria-hidden="true" focusable="false">
      <path d="M3.5 8.5C6 17.6 11.5 21.5 16 21.5S26 17.6 28.5 8.5" stroke="#9AA2B6" stroke-width="2.6" stroke-linecap="round" />
      <rect x="5.8" y="15.21" width="6.4" height="6.4" rx="1.7" fill="#FFFFFF" transform="rotate(19.4 9 18.41)" />
      <rect x="12.8" y="18.3" width="6.4" height="6.4" rx="1.7" fill="#7C95FF" />
      <rect x="19.8" y="15.21" width="6.4" height="6.4" rx="1.7" fill="#FFFFFF" transform="rotate(-19.4 23 18.41)" />
    </svg>
    <span class="name" aria-hidden="true">OrthoL<span class="i">ı</span>fe</span>
  `,
  styles: [`
    :host { display: inline-flex; align-items: center; gap: .3em; color: #FFFFFF; line-height: 1; user-select: none; }
    .mark { flex: none; width: 1.75em; height: 1.75em; }
    .name { font-family: var(--ol-font); font-weight: 750; font-variation-settings: "opsz" 96; letter-spacing: -.035em; white-space: nowrap; }
    .i { position: relative; }
    .i::after { content: ""; position: absolute; top: .195em; left: 50%; width: .17em; height: .17em; margin-left: -.075em; border-radius: .045em; background: #7C95FF; }
  `],
  host: { role: 'img', 'aria-label': 'OrthoLife' }
})
export class LogoComponent {}
