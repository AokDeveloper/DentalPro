import { Appointment, AppointmentMessageType, FirstMessageReason } from '../models/appointment';
import { toLocalDate, toTimeLabel } from './date-time';

/**
 * Hastalara WhatsApp'tan gönderilen mesajların TASLAK metinleri.
 * Metni değiştirmek için yalnızca burası düzenlenir. {gün} "24 Aralık Perşembe", {saat} "14.30" biçiminde randevudan dolar.
 * Mesajlarda hasta adı, klinik adı ve yapılacak işlem bilerek yer almaz.
 */
const MESSAGE_DRAFTS = {
    /** Randevu oluşturulunca */
    created: 'Merhaba, randevunuz oluşturuldu: {gün}, saat {saat}.',
    /** Randevunun günü ya da saati değişince */
    moved: 'Merhaba, randevunuzun zamanı değişti. Yeni randevunuz: {gün}, saat {saat}.',
    /** Randevudan bir gün önce */
    reminder: 'Merhaba, randevunuzu hatırlatırız: {gün}, saat {saat}. Gelemeyecekseniz lütfen haber verin.'
};

const DAY_FORMAT = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });

export function messageText(app: Appointment, type: AppointmentMessageType): string {
    const draft = type === AppointmentMessageType.Reminder ? MESSAGE_DRAFTS.reminder
        : app.firstMessageReason === FirstMessageReason.Moved ? MESSAGE_DRAFTS.moved
        : MESSAGE_DRAFTS.created;
    const date = new Date(app.date);
    return draft.replaceAll('{gün}', DAY_FORMAT.format(date)).replaceAll('{saat}', toTimeLabel(date).replace(':', '.'));
}

/** "(532) 123 45 67", "0532 123 45 67" veya "+90 532 123 45 67" → "905321234567"; Türkiye cep numarası değilse null */
export function toWhatsAppNumber(phone: string | null | undefined): string | null {
    const mobile = /^0*(?:90)?0?(5\d{9})$/.exec((phone ?? '').replace(/\D/g, ''));
    return mobile ? '90' + mobile[1] : null;
}

/**
 * Telefon ve tablette wa.me bağlantısı WhatsApp uygulamasına geçer. Bilgisayarda ise araya "Uygulamayı aç" sayfası girer;
 * bu yüzden orada uygulama kendi adresiyle (whatsapp://) doğrudan açılır. iPad kendini Mac olarak tanıttığı için dokunmatiğe de bakılır.
 */
export const OPENS_DESKTOP_APP = !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    && !(/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** WhatsApp'ı hastanın sohbetinde, metin hazır yazılmış olarak açan bağlantı. Kayıtlı numara cep numarası değilse null. */
export function whatsAppLink(app: Appointment, type: AppointmentMessageType): string | null {
    const number = toWhatsAppNumber(app.phoneNumber);
    if (!number) return null;
    const text = encodeURIComponent(messageText(app, type));
    return OPENS_DESKTOP_APP ? `whatsapp://send?phone=${number}&text=${text}` : `https://wa.me/${number}?text=${text}`;
}

/** Mesaj için WhatsApp'ın açıldığı an; açılmadıysa null */
export function messageOpenedAt(app: Appointment, type: AppointmentMessageType): string | null {
    return (type === AppointmentMessageType.Reminder ? app.reminderOpenedAt : app.firstMessageOpenedAt) ?? null;
}

/** İlk mesaj hâlâ gönderilecek mi? Sunucudaki listeyle aynı kural: hatırlatması gitmiş hastadan artık istenmez. */
export function firstMessagePending(app: Appointment): boolean {
    return !!app.firstMessageReason && !app.firstMessageOpenedAt && !app.reminderOpenedAt;
}

/** Randevudan bir önceki gün, 00:00 */
export function reminderDay(app: Pick<Appointment, 'date'>): Date {
    const day = new Date(app.date);
    day.setDate(day.getDate() - 1);
    day.setHours(0, 0, 0, 0);
    return day;
}

/**
 * Randevuya bir gün kala hastaya hangi mesaj gider? Normalde hatırlatma.
 * İlk mesaj hâlâ gönderilmediyse ya da o gün açıldıysa ilk mesaj yeter: hastaya üst üste iki mesaj gitmez.
 */
export function dayBeforeMessage(app: Appointment): AppointmentMessageType {
    const firstIsRecent = !app.reminderOpenedAt && !!app.firstMessageOpenedAt && app.firstMessageOpenedAt >= toLocalDate(reminderDay(app));
    return firstMessagePending(app) || firstIsRecent ? AppointmentMessageType.First : AppointmentMessageType.Reminder;
}
