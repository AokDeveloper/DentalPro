/** Koddaki bir "<" işaretinin görüntüdeki yeri */
export interface Filler { x0: number; y0: number; x1: number; y1: number; }

/**
 * Okuyucu harf ve rakamlarda iyi, boşlukları dolduran "<" işaretlerinde kötü: "YILMAZ<<AYSE" yerine "YILMAZ<KAYSE" okuyabiliyor.
 * Bu yüzden işaretler biçimlerinden bulunup okumadan önce görüntüden silinir; sözcüklerin arasında kaç tane olduğu ayrıca bilinir.
 */
export function eraseFillers(canvas: HTMLCanvasElement): Filler[] {
  const { width, height } = canvas;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  const image = context.getImageData(0, 0, width, height);
  const gray = new Uint8ClampedArray(width * height);
  for (let i = 0; i < gray.length; i++) gray[i] = 0.3 * image.data[4 * i] + 0.59 * image.data[4 * i + 1] + 0.11 * image.data[4 * i + 2];

  const ink = findInk(gray, width, height);
  const fillers = findShapes(ink, width, height).filter(shape => isFiller(shape, width));

  for (const { box } of fillers) paintOver(image.data, ink, width, height, box);
  context.putImageData(image, 0, 0);
  return fillers.map(shape => shape.box);
}

/** Satırların eğimi (radyan), yan yana duran işaretlerden bulunur */
export function tiltOf(fillers: Filler[]): number {
  const slopes: number[] = [];
  for (const a of fillers) {
    const size = a.y1 - a.y0;
    for (const b of fillers) {
      const dx = b.x0 - a.x0;
      const dy = (b.y0 + b.y1 - a.y0 - a.y1) / 2;
      if (dx > size * 3 && dx < size * 12 && Math.abs(dy) < dx * 0.15) slopes.push(dy / dx);
    }
  }
  return slopes.length ? Math.atan(slopes.sort((a, b) => a - b)[slopes.length >> 1]) : 0;
}

interface Shape { box: Filler; pixels: number[]; }

/** Çevresinden belirgin koyu noktalar; kartın deseninden ve gölgeden etkilenmesin diye her nokta kendi çevresiyle karşılaştırılır */
function findInk(gray: Uint8ClampedArray, width: number, height: number): Uint8Array {
  const stride = width + 1;
  const sums = new Float64Array(stride * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += gray[y * width + x];
      sums[(y + 1) * stride + x + 1] = sums[y * stride + x + 1] + row;
    }
  }

  const ink = new Uint8Array(width * height);
  const reach = Math.round(width / 60);
  for (let y = 0; y < height; y++) {
    const top = Math.max(0, y - reach), bottom = Math.min(height, y + reach + 1);
    for (let x = 0; x < width; x++) {
      const left = Math.max(0, x - reach), right = Math.min(width, x + reach + 1);
      const sum = sums[bottom * stride + right] - sums[top * stride + right] - sums[bottom * stride + left] + sums[top * stride + left];
      if (gray[y * width + x] < 0.9 * sum / ((bottom - top) * (right - left))) ink[y * width + x] = 1;
    }
  }
  return ink;
}

/** Birbirine değen noktalardan oluşan şekiller */
function findShapes(ink: Uint8Array, width: number, height: number): Shape[] {
  const visited = new Uint8Array(ink.length);
  const shapes: Shape[] = [];
  for (let start = 0; start < ink.length; start++) {
    if (!ink[start] || visited[start]) continue;
    visited[start] = 1;
    const pixels = [start];
    const box = { x0: width, y0: height, x1: 0, y1: 0 };
    for (let i = 0; i < pixels.length; i++) {
      const x = pixels[i] % width, y = (pixels[i] - x) / width;
      box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x);
      box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y);
      for (let ny = Math.max(0, y - 1); ny <= Math.min(height - 1, y + 1); ny++) {
        for (let nx = Math.max(0, x - 1); nx <= Math.min(width - 1, x + 1); nx++) {
          const next = ny * width + nx;
          if (ink[next] && !visited[next]) { visited[next] = 1; pixels.push(next); }
        }
      }
    }
    shapes.push({ box, pixels });
  }
  return shapes;
}

/** "<" biçimi: ucu solda, ortada; iki kolu sağa doğru açılır */
function isFiller({ box, pixels }: Shape, width: number): boolean {
  const w = box.x1 - box.x0, h = box.y1 - box.y0;
  const pitch = width / 34; // kart kutuyu doldurduğunda bir karakterin kapladığı genişlik
  if (h < pitch * 0.4 || h > pitch * 1.3 || w < h * 0.45 || w > h * 1.15) return false;

  const rows = new Set<number>();
  let near = 0;
  for (const pixel of pixels) {
    const x = pixel % width, y = (pixel - x) / width;
    const row = (y - box.y0) / h;
    // Çizginin kalınlığı kollar boyunca genişliğin yaklaşık dörtte biri
    if (Math.abs((x - box.x0) / w - (0.12 + 0.76 * Math.abs(2 * row - 1))) < 0.3) {
      near++;
      rows.add(Math.floor(row * 9.99));
    }
  }
  return near > pixels.length * 0.84 && rows.size === 10;
}

/** İşaretin yerini çevresindeki kart rengiyle doldurur */
function paintOver(data: Uint8ClampedArray, ink: Uint8Array, width: number, height: number, box: Filler) {
  const margin = 4;
  const x0 = Math.max(0, box.x0 - margin), x1 = Math.min(width - 1, box.x1 + margin);
  const y0 = Math.max(0, box.y0 - margin), y1 = Math.min(height - 1, box.y1 + margin);
  const paper = [0, 0, 0];
  let count = 0;
  const edge = (x: number, y: number) => {
    if (ink[y * width + x]) return;
    for (let c = 0; c < 3; c++) paper[c] += data[4 * (y * width + x) + c];
    count++;
  };
  for (let x = x0; x <= x1; x++) { edge(x, y0); edge(x, y1); }
  for (let y = y0; y <= y1; y++) { edge(x0, y); edge(x1, y); }
  if (!count) return;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      for (let c = 0; c < 3; c++) data[4 * (y * width + x) + c] = paper[c] / count;
    }
  }
}
