import { Directive, ElementRef, EventEmitter, HostBinding, Input, NgZone, Output, inject } from '@angular/core';

type Point = { x: number; y: number };

const CALM = window.matchMedia('(prefers-reduced-motion: reduce)');
const MAX_SCALE = 6;
/** Çift dokununca bu kadar büyür */
const TAP_SCALE = 2.5;

/**
 * İçindeki fotoğrafı parmakla büyütür: iki parmakla aç ve kapat, çift dokun, büyükken sürükle.
 * Büyütülmemişken yana kaydırmak (olMove) önceki ya da sonraki fotoğrafı, aşağı çekmek (olDismiss) kapatmayı ister.
 */
@Directive({ selector: '[olZoom]', standalone: true })
export class ZoomDirective {
  /** Gösterilen fotoğraf; değişince büyütme sıfırlanır */
  @Input() set olZoom(_photo: unknown) { this.place(1, 0, 0); }
  @Output() olMove = new EventEmitter<number>();
  @Output() olDismiss = new EventEmitter<void>();
  @HostBinding('style.touch-action') readonly touchAction = 'none';

  private stage = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private zone = inject(NgZone);

  private scale = 1;
  /** Fotoğrafın ortasının alanın ortasına uzaklığı */
  private x = 0;
  private y = 0;
  private fingers = new Map<number, Point>();
  /** Parmağın aldığı yol; dokunmayı sürüklemeden ayırır */
  private travelled = 0;
  private pinched = false;
  private lastTap = { at: 0, x: 0, y: 0 };

  constructor() {
    this.zone.runOutsideAngular(() => {
      this.stage.addEventListener('pointerdown', e => this.down(e));
      this.stage.addEventListener('pointermove', e => this.moveFinger(e));
      this.stage.addEventListener('pointerup', e => this.up(e));
      this.stage.addEventListener('pointercancel', e => this.up(e));
      // Tarayıcı bu dokunuşlardan kendi hareketini üretmesin (hızlı çekmenin ardından gelen dokunmayı yutuyordu)
      this.stage.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    });
  }

  private down(e: PointerEvent) {
    if (!this.fingers.size) { this.travelled = 0; this.pinched = false; }
    this.stage.setPointerCapture(e.pointerId);
    this.fingers.set(e.pointerId, this.point(e));
    this.pinched ||= this.fingers.size > 1;
  }

  private moveFinger(e: PointerEvent) {
    const before = this.fingers.get(e.pointerId);
    if (!before) return;
    const [a, b] = this.fingers.values();
    this.fingers.set(e.pointerId, this.point(e));
    const [c, d] = this.fingers.values();

    if (b) {
      // Parmakların ortasındaki nokta parmakların altında kalır
      const from = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const to = { x: (c.x + d.x) / 2, y: (c.y + d.y) / 2 };
      const scale = Math.min(MAX_SCALE, Math.max(0.7, this.scale * Math.hypot(d.x - c.x, d.y - c.y) / Math.max(1, Math.hypot(b.x - a.x, b.y - a.y))));
      const k = scale / this.scale;
      this.place(scale, to.x - (from.x - this.x) * k, to.y - (from.y - this.y) * k);
    } else {
      this.travelled += Math.abs(c.x - a.x) + Math.abs(c.y - a.y);
      this.place(this.scale, this.x + c.x - a.x, this.y + c.y - a.y);
    }
  }

  private up(e: PointerEvent) {
    const point = this.fingers.get(e.pointerId);
    if (!this.fingers.delete(e.pointerId) || this.fingers.size || !point) return;

    if (this.scale <= 1) {
      const { x, y } = this;
      this.place(1, 0, 0, true);
      if (this.pinched) return;
      if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y)) { this.zone.run(() => this.olMove.emit(x < 0 ? 1 : -1)); return; }
      if (y > 90) { this.zone.run(() => this.olDismiss.emit()); return; }
    } else {
      this.settle();
    }
    if (!this.pinched && this.travelled < 10 && e.type === 'pointerup') this.tap(e.timeStamp, point);
  }

  private tap(at: number, p: Point) {
    const second = at - this.lastTap.at < 320 && Math.hypot(p.x - this.lastTap.x, p.y - this.lastTap.y) < 40;
    this.lastTap = second ? { at: 0, x: 0, y: 0 } : { at, ...p };
    if (!second) return;
    if (this.scale > 1) { this.place(1, 0, 0, true); return; }
    this.place(TAP_SCALE, p.x * (1 - TAP_SCALE), p.y * (1 - TAP_SCALE));
    this.settle();
  }

  /** Büyütülmüş fotoğrafın kenarı alanın içinde kalmışsa kenara yaslanır */
  private settle() {
    const image = this.image;
    if (!image) return;
    const reach = (size: number, room: number) => Math.max(0, (size * this.scale - room) / 2);
    const keep = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value));
    this.place(this.scale, keep(this.x, reach(image.offsetWidth, this.stage.clientWidth)), keep(this.y, reach(image.offsetHeight, this.stage.clientHeight)), true);
  }

  private place(scale: number, x: number, y: number, smooth = false) {
    this.scale = scale;
    this.x = x;
    this.y = y;
    const image = this.image;
    if (!image) return;
    image.style.transition = smooth && !CALM.matches ? 'transform .2s ease-out' : 'none';
    image.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  }

  private get image(): HTMLImageElement | null {
    return this.stage.querySelector('img');
  }

  /** Alanın ortasına göre parmağın yeri */
  private point(e: PointerEvent): Point {
    const box = this.stage.getBoundingClientRect();
    return { x: e.clientX - box.left - box.width / 2, y: e.clientY - box.top - box.height / 2 };
  }
}
