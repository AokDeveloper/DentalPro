import { Appointment, AppointmentStatus } from '../models/appointment';

/** Bir randevu bloğunun süresi (dakika). Uzun randevular bu sürenin katlarıdır. */
export const SLOT_MINUTES = 30;

/** Mesai bitişi: hiçbir randevu bu saatten sonra bitemez */
export const DAY_END = '17:00';

/** Randevu verilebilen başlangıç saatleri: 08:30 – 16:30, yarım saatte bir */
export const WORKDAY_SLOTS: readonly string[] = (() => {
    const slots: string[] = [];
    for (let minutes = 8 * 60 + 30; minutes < 17 * 60; minutes += SLOT_MINUTES) {
        slots.push(`${Math.floor(minutes / 60).toString().padStart(2, '0')}:${(minutes % 60).toString().padStart(2, '0')}`);
    }
    return slots;
})();

/** Randevunun başlangıç ve bitiş anları (ms). Süresi bilinmeyen randevu tek blok sayılır. */
export function appointmentRange(app: Pick<Appointment, 'date' | 'duration'>): { start: number; end: number } {
    const start = new Date(app.date).getTime();
    return { start, end: start + (app.duration || SLOT_MINUTES) * 60000 };
}

/** Verilen an randevunun süresi içinde mi (ör. 10:00'da başlayan 60 dk'lık randevu 10:30'u da kaplar) */
export function coversMoment(app: Pick<Appointment, 'date' | 'duration'>, moment: Date): boolean {
    const { start, end } = appointmentRange(app);
    const t = moment.getTime();
    return t >= start && t < end;
}

/** İptal edilen randevunun saati boşa çıkar; diğer durumlar saati doldurur */
export function blocksTime(app: Pick<Appointment, 'status'>): boolean {
    return Number(app.status) !== AppointmentStatus.Cancelled;
}
