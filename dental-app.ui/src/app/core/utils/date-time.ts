// Sunucu tarihleri Türkiye yerel saatiyle, saat dilimi eki olmadan bekler ve döndürür
// (ör. "2026-12-22T10:30:00"). Bu dosyadaki yardımcılar bu biçimi üretir ve okur.

const pad = (n: number) => n.toString().padStart(2, '0');

/** Date → "2026-12-22T10:30:00" */
export function toLocalIso(d: Date): string {
    return `${toLocalDate(d)}T${toTimeLabel(d)}:00`;
}

/** Date → "2026-12-22" (doğum tarihi, fotoğraf tarihi gibi sadece gün olan alanlar için) */
export function toLocalDate(d: Date): string {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "2026-12-22" → o günün yerel 00:00'ı (saat dilimi kayması olmadan) */
export function parseLocalDate(value: string): Date {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
}

/** Date → "10:30" */
export function toTimeLabel(d: Date): string {
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Verilen günün "10:30" saatine denk gelen an */
export function atTime(day: Date, time: string): Date {
    const [h, m] = time.split(':').map(Number);
    const d = new Date(day);
    d.setHours(h, m, 0, 0);
    return d;
}

export function isSameDay(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Haftanın pazartesi günü 00:00 */
export function startOfWeek(d: Date): Date {
    const start = new Date(d);
    const day = start.getDay();
    start.setDate(start.getDate() - day + (day === 0 ? -6 : 1));
    start.setHours(0, 0, 0, 0);
    return start;
}

/** Haftanın pazar günü 23:59:59.999 */
export function endOfWeek(d: Date): Date {
    const end = startOfWeek(d);
    end.setDate(end.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return end;
}
