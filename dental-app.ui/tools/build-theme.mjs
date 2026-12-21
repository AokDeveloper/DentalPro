// OrthoLife PrimeNG temalarını üretir: PrimeNG'nin Lara (indigo) temalarındaki renkleri,
// köşe yuvarlaklığını ve yazı tipini OrthoLife marka değerleriyle değiştirir.
// Çalıştırma: npm run theme  (çıktı: src/assets/layout/styles/theme/ortholife-{light,dark}/theme.css)
// Üretilen dosyaları elle değiştirmeyin; renk değişikliği bu dosyadaki tablolardan yapılır.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = name => join(root, 'node_modules/primeng/resources/themes', name, 'theme.css');
const target = name => join(root, 'src/assets/layout/styles/theme', name, 'theme.css');

const FONT = '"Bricolage Grotesque Variable", system-ui, sans-serif';

// Açık tema: mürekkep (#1B1F3B) metin, mavi lastik (#2450E0) ana renk, soğuk gri zemin
const LIGHT = {
  // metin
  '#4b5563': '#2A2F4A', '#374151': '#1B1F3B', '#6b7280': '#555C74', '#9ca3af': '#8A91A8',
  // yüzeyler ve çizgiler
  '#f9fafb': '#F4F5F9', '#f3f4f6': '#ECEEF4', '#e5e7eb': '#DDE0EA', '#d1d5db': '#C9CDDA',
  '#dfe7ef': '#DDE0EA', '#f6f9fc': '#F0F2F8',
  // ana renk
  '#6366F1': '#2450E0', '#4F46E5': '#1D42BD', '#4338CA': '#1A3BAA', '#C7D2FE': '#B9C8F6',
  '#EEF2FF': '#EEF2FE', '#E0E7FF': '#DCE4FF', 'rgba(99, 102, 241,': 'rgba(36, 80, 224,',
  // anlamlı renkler: silme ve iptal, başarı, uyarı, bilgi, ikincil (beyaz yazıyla en az 4.5:1 okunurluk)
  '#ef4444': '#C8234E', '#dc2626': '#A91D42', '#b91c1c': '#8E1838', '#e24c4c': '#C8234E', 'rgba(239, 68, 68,': 'rgba(200, 35, 78,',
  '#22c55e': '#157F54', '#16a34a': '#12704A', '#15803d': '#0E5C3C', 'rgba(34, 197, 94,': 'rgba(21, 127, 84,',
  '#f97316': '#B35A0E', '#ea580c': '#9A4D0B', '#c2410c': '#7F3F09', 'rgba(249, 115, 22,': 'rgba(179, 90, 14,',
  '#0ea5e9': '#2450E0', '#0284c7': '#1D42BD', '#0369a1': '#1A3BAA', 'rgba(14, 165, 233,': 'rgba(36, 80, 224,',
  '#64748b': '#555C74', '#475569': '#454C66', '#334155': '#353B57', 'rgba(100, 116, 139,': 'rgba(85, 92, 116,'
};

// Koyu tema: gece laciverti zemin, açık mavi ana renk
const DARK = {
  '#111827': '#0F1226', '#1f2937': '#181C36', '#424b57': '#2C3260', '#374151': '#232848',
  '#1c2127': '#14172E', '#030712': '#0F1226',
  '#818cf8': '#7C95FF', 'rgba(129, 140, 248,': 'rgba(124, 149, 255,', '#a5b4fc': '#98AEFF', '#c7d2fe': '#B4C3FF',
  '#f87171': '#F0789A', 'rgba(248, 113, 113,': 'rgba(240, 120, 154,',
  '#4ade80': '#4CC793', 'rgba(74, 222, 128,': 'rgba(76, 199, 147,',
  '#38bdf8': '#7C95FF', 'rgba(56, 189, 248,': 'rgba(124, 149, 255,',
  '#94a3b8': '#A9AFC8'
};

// --primary-50…900 ölçeği PrimeNG Lara'daki gibi ana renkten türetilir (beyazla açılır, siyahla koyulaşır)
const MIX = { 50: 0.95, 100: 0.75, 200: 0.55, 300: 0.35, 400: 0.15, 500: 0, 600: -0.15, 700: -0.3, 800: -0.45, 900: -0.6 };
function primaryScale(hex) {
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return Object.entries(MIX).map(([step, w]) => {
    const mixed = rgb.map(c => Math.round(w >= 0 ? c + (255 - c) * w : c * (1 + w)));
    return `  --primary-${step}:#${mixed.map(c => c.toString(16).padStart(2, '0')).join('')};`;
  }).join('\n');
}

function build(from, to, colors, primary) {
  let css = readFileSync(source(from), 'utf8');

  // Renk paleti değişkenleri (--blue-500 vb.) olduğu gibi kalır; sadece --primary-* ölçeği ve bileşen renkleri değişir
  const paletteStart = css.indexOf(':root {\n  --blue-50');
  const paletteEnd = css.indexOf('}', paletteStart) + 1;
  const palette = css.slice(paletteStart, paletteEnd)
    .replace(/(  --primary-\d+:#[0-9a-f]{6};\n?)+/i, primaryScale(primary) + '\n');
  let rest = css.slice(0, paletteStart) + '/*__PALETTE__*/' + css.slice(paletteEnd);

  // Inter yazı tipi dosyaları projede yok; yerine Bricolage Grotesque kullanılır (styles.scss içinde yüklenir)
  rest = rest.replace(/@font-face\s*\{[^}]*Inter[^}]*\}\s*/g, '');
  rest = rest.replace(/"Inter var", sans-serif/g, FONT);
  rest = rest.replace(/"cv02", "cv03", "cv04", "cv11"/g, 'normal');

  for (const [from, to] of Object.entries(colors)) rest = rest.split(from).join(to);
  rest = rest.replace(/radius: 6px/g, 'radius: 8px');

  const header = `/* OrthoLife ${to.endsWith('dark') ? 'koyu' : 'açık'} tema: tools/build-theme.mjs ile ${from} temasından üretilir, elle değiştirmeyin. */\n`;
  mkdirSync(dirname(target(to)), { recursive: true });
  writeFileSync(target(to), header + rest.replace('/*__PALETTE__*/', palette));
  console.log('yazıldı:', target(to));
}

build('lara-light-indigo', 'ortholife-light', LIGHT, '#2450E0');
build('lara-dark-indigo', 'ortholife-dark', DARK, '#7C95FF');
