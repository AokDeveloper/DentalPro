import { Component, ElementRef, EventEmitter, OnDestroy, Output, ViewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import { ButtonModule } from 'primeng/button';

import { IdCard, parseIdCard } from '../../../core/utils/id-card-code';
import { MOBILE_DEVICE } from '../../../core/utils/media';
import { SHEET_DIALOG } from '../../../shared/sheet/phone-sheet.directive';
import { CodeReader } from './code-reader';

/** Okuyucuya verilen görüntünün genişliği; daha büyüğü yavaşlatıyor, daha küçüğünde harfler karışıyor */
const IMAGE_WIDTH = 1200;

/** Kimlik okutulabilen cihaz: kamerası olan telefon ve tablet, HTTPS üzerinden */
export const CAN_SCAN_ID = MOBILE_DEVICE && !!navigator.mediaDevices?.getUserMedia;

/**
 * Kimlik kartının arkasındaki üç satırlık kodu canlı kameradan okur. Fotoğraf çekilmez, görüntü cihazdan çıkmaz ve saklanmaz.
 * Kamera ve okuyucu yalnızca pencere açıkken çalışır.
 */
@Component({
  selector: 'app-id-scanner',
  standalone: true,
  imports: [NgIf, ButtonModule, SHEET_DIALOG],
  template: `
    <p-dialog [visible]="visible" (visibleChange)="close()" header="Kimliğin arkasını okutun" [modal]="true" [draggable]="false" [resizable]="false"
              styleClass="ol-scan-dialog">
      <div class="stage">
        <video #video autoplay muted playsinline [muted]="true" aria-label="Kamera görüntüsü"></video>
        <div class="frame" *ngIf="!error"><div class="code" #code></div></div>
        <div class="problem" *ngIf="error" role="alert">
          <p>{{ error }}</p>
          <button pButton type="button" icon="pi pi-refresh" label="Tekrar dene" (click)="open()"></button>
        </div>
      </div>
      <div class="help" *ngIf="!error">
        <p role="status">{{ ready ? 'Kartı çerçeveye, üç satırlık kodu alttaki kutuya getirin ve sabit tutun.' : 'Okuyucu hazırlanıyor, ilk seferde biraz sürebilir.' }}</p>
        <p class="note">Parlama olursa kartı hafifçe eğin. Eski mavi nüfus cüzdanında bu kod yoktur. Görüntü bu cihazdan çıkmaz ve saklanmaz.</p>
      </div>
    </p-dialog>
  `,
  styleUrl: './id-scanner.component.scss'
})
export class IdScannerComponent implements OnDestroy {
  @Output() scanned = new EventEmitter<IdCard>();

  @ViewChild('video') private video?: ElementRef<HTMLVideoElement>;
  @ViewChild('code') private code?: ElementRef<HTMLElement>;

  visible = false;
  ready = false;
  error: string | null = null;

  private camera?: MediaStream;
  private reader?: CodeReader;
  /** Her açılışta artar; kapatılmış bir okutmadan sonradan gelen kamera ve okuyucu böyle anlaşılır */
  private session = 0;

  async open() {
    this.stop();
    const session = this.session;
    this.visible = true;
    this.ready = false;
    this.error = null;

    try {
      await Promise.all([this.startCamera(session), this.startReader(session)]);
      if (session !== this.session) return;
      this.ready = true;
      const card = await this.scan(session);
      if (!card) return;
      this.close();
      this.scanned.emit(card);
    } catch (err) {
      if (session !== this.session) return;
      this.stop();
      this.error = problemOf(err);
    }
  }

  close() {
    this.stop();
    this.visible = false;
  }

  ngOnDestroy() {
    this.stop();
  }

  private stop() {
    this.session++;
    this.camera?.getTracks().forEach(track => track.stop());
    this.reader?.close();
    this.camera = this.reader = undefined;
  }

  private async startCamera(session: number) {
    const camera = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: 3840 }, height: { ideal: 2160 } }
    });
    if (session !== this.session) return camera.getTracks().forEach(track => track.stop());
    this.camera = camera;
    this.video!.nativeElement.srcObject = camera;
  }

  private async startReader(session: number) {
    const reader = await CodeReader.create();
    if (session !== this.session) return reader.close();
    this.reader = reader;
  }

  /** Kod okunana kadar kameradan görüntü alıp dener. Adın kontrol hanesi olmadığı için aynı sonuç iki kez çıkmalı. */
  private async scan(session: number): Promise<IdCard | null> {
    const seen = new Set<string>();
    const canvas = document.createElement('canvas');
    while (true) {
      if (this.drawCode(canvas)) {
        const lines = await this.reader!.read(canvas);
        if (session !== this.session) return null;
        const card = parseIdCard(lines);
        const key = JSON.stringify(card);
        if (card && seen.has(key)) return card;
        if (card) seen.add(key);
      }
      // Ekran çizilsin; uygulama arkadayken de beklenir
      await new Promise(resolve => requestAnimationFrame(resolve));
      if (session !== this.session) return null;
    }
  }

  /** Kameradaki görüntünün kod kutusunda kalan bölümünü çizer; görüntü henüz gelmediyse false */
  private drawCode(canvas: HTMLCanvasElement): boolean {
    const video = this.video!.nativeElement;
    if (video.readyState < video.HAVE_CURRENT_DATA || !video.videoWidth || !this.code) return false;

    // object-fit: cover: görüntü alanı doldurur, taşan kenarları iki yandan eşit kesilir
    const area = video.getBoundingClientRect();
    const box = this.code.nativeElement.getBoundingClientRect();
    const scale = Math.max(area.width / video.videoWidth, area.height / video.videoHeight);
    const x = (box.x - area.x - area.width / 2) / scale + video.videoWidth / 2;
    const y = (box.y - area.y - area.height / 2) / scale + video.videoHeight / 2;

    canvas.width = IMAGE_WIDTH;
    canvas.height = Math.round(IMAGE_WIDTH * box.height / box.width);
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    context.imageSmoothingQuality = 'high';
    context.drawImage(video, x, y, box.width / scale, box.height / scale, 0, 0, canvas.width, canvas.height);
    return true;
  }
}

function problemOf(err: unknown): string {
  const name = err instanceof DOMException ? err.name : '';
  if (name === 'NotAllowedError') return 'Kamera izni verilmedi. Tarayıcının ya da telefonun ayarlarından bu site için kameraya izin verin.';
  if (name === 'NotFoundError' || name === 'NotReadableError') return 'Kamera açılamadı. Kamerayı kullanan başka bir uygulama varsa kapatın.';
  return 'Okuyucu açılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.';
}
