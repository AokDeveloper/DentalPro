import { Component } from '@angular/core';
import { NgFor } from '@angular/common';

interface Bracket { x: number; y: number; angle: number; delay: number; }

// Yay, yukarıdan bakılan bir diş kavsi gibi: tepe noktası ortada, iki ucu aşağıda.
// Kuadratik eğri parabol çizer; braketler eğri üstünde eşit aralıklarla dizilir.
const P0 = { x: 30, y: 174 };
const P1 = { x: 160, y: -126 };
const P2 = { x: 290, y: 174 };
const BRACKETS = 12;

function point(t: number) {
  const u = 1 - t;
  return {
    x: u * u * P0.x + 2 * u * t * P1.x + t * t * P2.x,
    y: u * u * P0.y + 2 * u * t * P1.y + t * t * P2.y
  };
}

function tangentAngle(t: number) {
  const dx = 2 * (1 - t) * (P1.x - P0.x) + 2 * t * (P2.x - P1.x);
  const dy = 2 * (1 - t) * (P1.y - P0.y) + 2 * t * (P2.y - P1.y);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

/** Braketleri yay boyunca eşit uzaklıkta yerleştirir (t'ye göre değil, uzunluğa göre) */
function placeBrackets(): Bracket[] {
  const steps = 400;
  const lengths = [0];
  let prev = point(0);
  for (let i = 1; i <= steps; i++) {
    const p = point(i / steps);
    lengths.push(lengths[i - 1] + Math.hypot(p.x - prev.x, p.y - prev.y));
    prev = p;
  }
  const total = lengths[steps];
  const margin = 0.07;
  return Array.from({ length: BRACKETS }, (_, i) => {
    const target = total * (margin + ((1 - 2 * margin) * i) / (BRACKETS - 1));
    const index = lengths.findIndex(l => l >= target);
    const t = index / steps;
    const p = point(t);
    return { x: +p.x.toFixed(1), y: +p.y.toFixed(1), angle: +tangentAngle(t).toFixed(1), delay: 450 + i * 45 };
  });
}

/**
 * Giriş ekranındaki çizim: diş kavsine takılmış ark teli ve braketler.
 * Sayfa açılırken tel çizilir, braketler sırayla yerine oturur (hareket azaltma tercihinde durur).
 */
@Component({
  selector: 'ol-arch-wire',
  standalone: true,
  imports: [NgFor],
  template: `
    <svg viewBox="0 0 320 196" aria-hidden="true" focusable="false">
      <path class="wire" pathLength="1" d="M30 174 Q160 -126 290 174" />
      <g *ngFor="let b of brackets; let i = index" class="bracket" [attr.transform]="'translate(' + b.x + ' ' + b.y + ') rotate(' + b.angle + ')'">
        <g [style.animation-delay.ms]="b.delay">
          <rect x="-11" y="-9" width="22" height="18" rx="4" />
          <rect class="tie" [class.tie-alt]="i === 5 || i === 6" x="-6.5" y="-5" width="13" height="10" rx="3" />
        </g>
      </g>
    </svg>
  `,
  styles: [`
    :host { display: block; }
    svg { display: block; width: 100%; height: auto; overflow: visible; }
    .wire { fill: none; stroke: var(--ol-chrome-text-muted); stroke-width: 3; stroke-linecap: round; stroke-dasharray: 1; animation: draw .7s ease-out both; }
    .bracket > g { animation: seat .35s cubic-bezier(.3, 1.4, .5, 1) both; }
    .bracket rect { fill: var(--ol-chrome-text); }
    .bracket .tie { fill: none; stroke: var(--ol-chrome-accent); stroke-width: 3; }
    .bracket .tie-alt { stroke: #F0789A; }
    @keyframes draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes seat { from { opacity: 0; transform: scale(.4); } to { opacity: 1; transform: scale(1); } }
    @media (prefers-reduced-motion: reduce) { .wire, .bracket > g { animation: none; } }
  `]
})
export class ArchWireComponent {
  readonly brackets = placeBrackets();
}
