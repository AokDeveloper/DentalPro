import { Component } from '@angular/core';
import { NgFor } from '@angular/common';

type Point = [x: number, y: number];

// Üst çene, diş şemalarındaki gibi: ön dişler yukarıda, hastanın sağı solda, orta çizgi x = 0.
// Ölçüler milimetredir; çizim birimi bunun MM katıdır.
const MM = 6;

/** Ark telinin sol yarısı: arkadan orta çizgiye uzanan kübik eğri. Sağ yarısı bunun aynasıdır. */
const WIRE: Point[] = [[-30.5, 47], [-30, 18], [-19, 0], [0, 0]];
/** Telin son dişten sonra uzanan ucu */
const TAIL = 1.7;

/** Dişlerin genişliği ve derinliği, 7 numaradan 1 numaraya */
const TEETH = [[9.8, 11], [10.4, 11.4], [6.9, 9.4], [7.1, 9.4], [7.8, 8.6], [6.7, 6.6], [8.7, 7.4]];

/** Telin sol yarısından noktalar; `s` telin ucundan o noktaya kadar olan uzunluktur */
const SAMPLES = sampleWire();
const LENGTH = SAMPLES[SAMPLES.length - 1].s;

function sampleWire() {
  const [[x, y]] = WIRE;
  const samples = [{ x, y, s: 0 }];
  for (let i = 1; i <= 400; i++) {
    const t = i / 400, u = 1 - t, last = samples[i - 1];
    const at = (axis: 0 | 1) => u ** 3 * WIRE[0][axis] + 3 * u * u * t * WIRE[1][axis] + 3 * u * t * t * WIRE[2][axis] + t ** 3 * WIRE[3][axis];
    samples.push({ x: at(0), y: at(1), s: last.s + Math.hypot(at(0) - last.x, at(1) - last.y) });
  }
  return samples;
}

function wireAt(s: number) {
  const i = Math.max(1, SAMPLES.findIndex(p => p.s >= Math.min(s, LENGTH)));
  const { x, y } = SAMPLES[i];
  return { x, y, angle: Math.atan2(y - SAMPLES[i - 1].y, x - SAMPLES[i - 1].x) };
}

/** Telin `s` uzunluğundaki noktasından damağa doğru `depth` kadar içerisi */
function inside(s: number, depth: number): Point {
  const { x, y, angle } = wireAt(s);
  return [x - Math.sin(angle) * depth, y + Math.cos(angle) * depth];
}

const units = (...values: number[]) => values.map(v => +(v * MM).toFixed(1)).join(' ');

/** Köşeleri yuvarlatılmış kapalı çizgi */
function outline(corners: Point[], radii: number[]): string {
  const toward = (from: Point, to: Point, distance: number) => {
    const ratio = Math.min(distance / Math.hypot(to[0] - from[0], to[1] - from[1]), .5);
    return units(from[0] + (to[0] - from[0]) * ratio, from[1] + (to[1] - from[1]) * ratio);
  };
  return corners.map((corner, i) => {
    const before = corners[(i || corners.length) - 1], after = corners[(i + 1) % corners.length];
    return `${i ? 'L' : 'M'}${toward(corner, before, radii[i])}Q${units(...corner)} ${toward(corner, after, radii[i])}`;
  }).join('') + 'Z';
}

/** Dişleri tel boyunca yan yana dizer. Yan kenarlar tele dik indiği için komşu dişler üst üste binmez. */
function layTeeth() {
  const stretch = (LENGTH - TAIL) / TEETH.reduce((sum, [width]) => sum + width, 0);
  let s = TAIL;
  const half = TEETH.map(([width, depth], i) => {
    const start = s + .22, end = (s += width * stretch) - .22, middle = (start + end) / 2;
    const { x, y, angle } = wireAt(middle);
    return {
      tooth: 7 - i,
      corners: [inside(start, 0), inside(middle, -.1), inside(end, 0), inside(end, depth), inside(start, depth)],
      label: inside(middle, depth * .6),
      x, y, angle
    };
  });
  // side: diş numarasının ilk hanesi (1 hastanın sağı, 2 solu)
  const place = (side: 1 | 2) => (t: typeof half[number]) => {
    const mirror = side === 1 ? 1 : -1;
    const [labelX, labelY] = t.label;
    return {
      number: `${side}${t.tooth}`,
      front: t.tooth === 1,
      path: outline(t.corners.map(([x, y]) => [x * mirror, y]), [1.2, 0, 1.2, 3, 3]),
      labelX: labelX * mirror * MM,
      labelY: labelY * MM,
      bracket: `translate(${units(t.x * mirror, t.y)}) rotate(${(t.angle * mirror * 180 / Math.PI).toFixed(1)})`
    };
  };
  return [...half.map(place(1)), ...half.map(place(2)).reverse()];
}

/**
 * Giriş ekranındaki çizim: üst çene, dişlere takılmış ark teli ve braketler.
 * Üç saniyede bir tel baştan çizilir, braketler sırayla yeniden oturur. Her turda lastiklerin rengi değişir,
 * hastanın kontrolde yeni renk seçmesi gibi. Hareket azaltma tercihinde çizim durur.
 */
@Component({
  selector: 'ol-arch-wire',
  standalone: true,
  imports: [NgFor],
  template: `
    <svg viewBox="-213 -20 426 312" aria-hidden="true" focusable="false">
      <!-- Dışa doğru büyüyen ark formları -->
      <linearGradient id="ol-arch-fade" gradientUnits="userSpaceOnUse" x1="0" y1="90" x2="0" y2="300">
        <stop class="fade" /><stop class="fade" offset="1" stop-opacity="0" />
      </linearGradient>
      <path *ngFor="let size of forms" class="form" [attr.d]="wire" [attr.transform]="'translate(0 282) scale(' + size + ') translate(0 -282)'" />

      <g *ngFor="let t of teeth">
        <path class="tooth" [attr.d]="t.path" />
        <text class="number" [attr.x]="t.labelX" [attr.y]="t.labelY" dy=".35em">{{ t.number }}</text>
      </g>

      <path class="wire" pathLength="1" [attr.d]="wire" />
      <path class="wire new" pathLength="1" [attr.d]="wire" />
      <g *ngFor="let t of bracketed; let i = index" class="bracket" [attr.transform]="t.bracket">
        <g [style.--delay]="450 + i * 45 + 'ms'">
          <rect x="-13" y="-10.5" width="26" height="21" rx="4.6" />
          <rect class="tie" [class.front]="t.front" x="-7.6" y="-5.8" width="15.2" height="11.6" rx="3.4" />
        </g>
      </g>
    </svg>
  `,
  styles: [`
    :host { display: block; }
    svg { display: block; width: 100%; height: auto; overflow: visible; }

    .fade { stop-color: var(--ol-chrome-accent); }
    .form { fill: none; stroke: url(#ol-arch-fade); stroke-opacity: .22; vector-effect: non-scaling-stroke; }
    .tooth { fill: var(--ol-chrome-accent); fill-opacity: .13; stroke: var(--ol-chrome-accent); stroke-opacity: .3; }
    .number { fill: var(--ol-chrome-text-muted); fill-opacity: .8; font-size: 10.5px; font-weight: 500; text-anchor: middle; }
    @container (max-width: 300px) { .number { display: none; } }

    .wire { fill: none; stroke: var(--ol-chrome-text-muted); stroke-width: 3.4; stroke-linecap: round; stroke-dasharray: 1 2; animation: draw .7s ease-out both; }
    .new { stroke: var(--ol-chrome-text); opacity: 0; animation: renew 3s infinite both; }
    .bracket > g { transform-box: fill-box; transform-origin: center; animation: seat 3s infinite both; animation-delay: var(--delay); }
    .bracket rect { fill: var(--ol-chrome-text); }
    .bracket .tie { fill: none; stroke: var(--ol-chrome-accent); stroke-width: 3.4; animation: tie 12s step-end infinite both; animation-delay: var(--delay); }
    .bracket .front { stroke: #F0789A; animation-name: tie-front; }
    @media (prefers-reduced-motion: reduce) { .wire, .bracket > g, .bracket .tie { animation: none; } }

    @keyframes draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes renew {
      0% { opacity: 1; stroke-dashoffset: 1; animation-timing-function: ease-out; }
      23% { opacity: 1; stroke-dashoffset: 0; }
      55%, 100% { opacity: 0; stroke-dashoffset: 0; }
    }
    @keyframes seat {
      0% { opacity: 0; transform: scale(.4); animation-timing-function: cubic-bezier(.3, 1.4, .5, 1); }
      12%, 96% { opacity: 1; transform: scale(1); }
      100% { opacity: 0; transform: scale(.4); }
    }
    @keyframes tie { 0% { stroke: #7C95FF; } 25% { stroke: #4CC793; } 50% { stroke: #F0789A; } 75% { stroke: #B39CFF; } }
    @keyframes tie-front { 0% { stroke: #F0789A; } 25% { stroke: #F2B04F; } 50% { stroke: #7C95FF; } 75% { stroke: #4FC7D9; } }
  `]
})
export class ArchWireComponent {
  readonly forms = [1.2, 1.44, 1.73, 2.08];
  readonly wire = `M${units(...WIRE[0])}C${units(...WIRE[1], ...WIRE[2], ...WIRE[3])}S${units(-WIRE[1][0], WIRE[1][1], -WIRE[0][0], WIRE[0][1])}`;
  readonly teeth = layTeeth();
  /** Yedi numaralarda braket yok */
  readonly bracketed = this.teeth.filter(t => !t.number.endsWith('7'));
}
