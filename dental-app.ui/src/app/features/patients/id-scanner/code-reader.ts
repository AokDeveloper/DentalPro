import type { Page, Worker } from 'tesseract.js';
import { Filler, eraseFillers, tiltOf } from './fillers';

/** Okuyucunun dosyaları (angular.json oraya kopyalar); yalnızca kimlik okutulurken iner, sonra cihazda saklanır */
const FILES = new URL('assets/ocr', document.baseURI).href;
/** Bundan az eğik satırlar düzeltilmeden de okunuyor */
const MAX_TILT = 0.012;

/** Görüntüdeki yazıyı cihazın kendisinde okuyan Tesseract. Görüntü sunucuya gönderilmez. İşi bitince close() ile kapatılmalı. */
export class CodeReader {
  private reading: Promise<unknown> = Promise.resolve();

  private constructor(private worker: Worker) {}

  static async create(): Promise<CodeReader> {
    const { createWorker, OEM, PSM } = await import('tesseract.js');
    // Dil dosyası inmezse createWorker sonuçlanmıyor, hata yalnızca errorHandler'a geliyor
    const worker = await new Promise<Worker>((resolve, reject) => {
      createWorker('eng', OEM.LSTM_ONLY, {
        workerPath: `${FILES}/worker.min.js`,
        corePath: FILES,
        langPath: FILES,
        workerBlobURL: false,
        cacheMethod: 'none', // service worker zaten saklıyor
        errorHandler: reject
      }).then(resolve, reject);
    });
    await worker.setParameters({
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK
    });
    return new CodeReader(worker);
  }

  /** Süren okuma bitince kapanır; yarıda kesilirse Tesseract hata veriyor */
  close() {
    const terminate = () => this.worker.terminate();
    this.reading.then(terminate, terminate);
  }

  /** Koddaki satırlar; "<" işaretleri sözcüklerin arasında ve sonunda yerlerine konur */
  async read(canvas: HTMLCanvasElement): Promise<string[]> {
    let fillers = eraseFillers(canvas);
    const tilt = tiltOf(fillers);
    if (Math.abs(tilt) > MAX_TILT) {
      // İşaretler silindiği için yerleri de görüntüyle birlikte döndürülür
      fillers = rotate(canvas, -tilt, fillers);
    }
    const reading = this.worker.recognize(canvas, {}, { blocks: true });
    this.reading = reading;
    const { data } = await reading;
    return linesOf(data, fillers);
  }
}

function rotate(canvas: HTMLCanvasElement, angle: number, fillers: Filler[]): Filler[] {
  const { width, height } = canvas;
  const copy = document.createElement('canvas');
  copy.width = width;
  copy.height = height;
  copy.getContext('2d')!.drawImage(canvas, 0, 0);

  const context = canvas.getContext('2d')!;
  context.save();
  context.translate(width / 2, height / 2);
  context.rotate(angle);
  context.drawImage(copy, -width / 2, -height / 2);
  context.restore();

  const cos = Math.cos(angle), sin = Math.sin(angle);
  return fillers.map(f => {
    const x = (f.x0 + f.x1 - width) / 2, y = (f.y0 + f.y1 - height) / 2;
    const dx = x * cos - y * sin + width / 2 - (f.x0 + f.x1) / 2, dy = x * sin + y * cos + height / 2 - (f.y0 + f.y1) / 2;
    return { x0: f.x0 + dx, x1: f.x1 + dx, y0: f.y0 + dy, y1: f.y1 + dy };
  });
}

function linesOf(page: Page, fillers: Filler[]): string[] {
  const lines = (page.blocks ?? []).flatMap(block => block.paragraphs).flatMap(paragraph => paragraph.lines);
  return lines.map(line => {
    const symbols = line.words.flatMap(word => word.symbols);
    const top = Math.min(...symbols.map(s => s.bbox.y0)), bottom = Math.max(...symbols.map(s => s.bbox.y1));
    const inLine = fillers.filter(f => middle(f.y0, f.y1) > top && middle(f.y0, f.y1) < bottom);
    const signs = [
      ...symbols.map(s => ({ x: middle(s.bbox.x0, s.bbox.x1), text: s.text })),
      ...inLine.map(f => ({ x: middle(f.x0, f.x1), text: '<' }))
    ].sort((a, b) => a.x - b.x);
    // Aynı yerde iki karakter olmaz; okuyucu bazen tek bir O'yu "O0" diye yazıyor
    return signs.filter((s, i) => !i || s.x - signs[i - 1].x > (bottom - top) * 0.25).map(s => s.text).join('');
  });
}

const middle = (a: number, b: number) => (a + b) / 2;
