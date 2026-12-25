/** Kimlik kartından okunan bilgiler */
export interface IdCard {
  tckn: string;
  /** Kodda Türkçe harf yoktur: "Ayşe" → "Ayse" */
  firstName: string;
  lastName: string;
  birthDate: Date;
  /** Ad koda sığmamış, sonu eksik olabilir */
  nameCut: boolean;
}

const LINE_LENGTH = 30;

/**
 * Yeni TC kimlik kartının arkasındaki üç satırlık kodu (ICAO 9303, TD1) okur:
 *   I<TUR + belge no (9) + kontrol + < + TC kimlik no
 *   doğum tarihi (YYAAGG) + kontrol + cinsiyet + son geçerlilik + kontrol + TUR
 *   SOYAD<<AD<İKİNCİ<AD
 * Numaranın ve doğum tarihinin kontrol haneleri tutmuyorsa ya da satırlardan biri eksik okunduysa null döner.
 */
export function parseIdCard(lines: string[]): IdCard | null {
  for (let i = 0; i + 2 < lines.length; i++) {
    const tckn = readTckn(lines[i]);
    const birthDate = tckn && readBirthDate(lines[i + 1]);
    const name = birthDate && readName(lines[i + 2]);
    if (name) return { tckn, birthDate, ...name };
  }
  return null;
}

/** 11 hane, son ikisi öncekilerden hesaplanır */
export function isValidTckn(tckn: string): boolean {
  if (!/^[1-9]\d{10}$/.test(tckn)) return false;
  const d = [...tckn].map(Number);
  const odd = d[0] + d[2] + d[4] + d[6] + d[8];
  const even = d[1] + d[3] + d[5] + d[7];
  return (odd * 7 + even * 9) % 10 === d[9] && (odd + even + d[9]) % 10 === d[10];
}

function readTckn(line: string): string | null {
  const rest = line.match(/TUR.+?<(.{11})(?:<|$)/);
  const tckn = rest && toDigits(rest[1]);
  return tckn && isValidTckn(tckn) ? tckn : null;
}

function readBirthDate(line: string): Date | null {
  const match = line.match(/^(.{6})(.).{8}TUR/);
  if (!match) return null;
  const digits = toDigits(match[1]);
  if (!/^\d{6}$/.test(digits) || checkDigit(digits) !== toDigits(match[2])) return null;

  const [yy, month, day] = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].map(Number);
  // Kodda yüzyıl yok: gelecekte kalan tarih geçen yüzyıldandır
  let date = new Date(2000 + yy, month - 1, day);
  if (date > new Date()) date = new Date(1900 + yy, month - 1, day);
  return date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

function readName(line: string): Pick<IdCard, 'firstName' | 'lastName' | 'nameCut'> | null {
  // Adın kontrol hanesi yok; atlanan ya da fazladan okunan harf satırın uzunluğundan anlaşılır
  if (line.length !== LINE_LENGTH) return null;
  const match = toLetters(line).match(/^([A-Z]+(?:<[A-Z]+)*)<<([A-Z]+(?:<[A-Z]+)*)<*$/);
  return match && { lastName: toName(match[1]), firstName: toName(match[2]), nameCut: !line.endsWith('<<') };
}

/** "MEHMET<ALI" → "Mehmet Ali". Koddaki I, İ de olabilir ı da; daha sık geçen İ sayılır. */
function toName(value: string): string {
  return value.split('<')
    .map(word => word.replace(/I/g, 'İ'))
    .map(word => word[0] + word.slice(1).toLocaleLowerCase('tr-TR'))
    .join(' ');
}

/** Rakamlar 7, 3, 1 ağırlıklarıyla çarpılıp toplanır, toplamın son hanesi kontrol hanesidir */
function checkDigit(digits: string): string {
  return String([...digits].reduce((sum, d, i) => sum + Number(d) * [7, 3, 1][i % 3], 0) % 10);
}

// Satırın o yerinde yalnızca rakam ya da yalnızca harf olabildiği için birbirine benzeyenler düzeltilir
const LOOKALIKES = ['O0', 'Q0', 'D0', 'I1', 'L1', 'Z2', 'S5', 'G6', 'B8'];
const toDigits = (value: string) => value.replace(/[A-Z]/g, c => LOOKALIKES.find(p => p[0] === c)?.[1] ?? c);
const toLetters = (value: string) => value.replace(/\d/g, c => LOOKALIKES.find(p => p[1] === c)?.[0] ?? c);
