/** "(532) 123 45 67", "0532 123 45 67" veya "+90 532 123 45 67" → "905321234567"; Türkiye cep numarası değilse null */
export function toWhatsAppNumber(phone: string | null | undefined): string | null {
    const mobile = /^0*(?:90)?0?(5\d{9})$/.exec((phone ?? '').replace(/\D/g, ''));
    return mobile ? '90' + mobile[1] : null;
}

/** Numarayı arayan bağlantı. Kayıtlı numaralar başında 0 olmadan durduğu için on haneliye ülke kodu eklenir. */
export function callLink(phone: string | null | undefined): string {
    const digits = (phone ?? '').replace(/\D/g, '');
    return 'tel:' + (digits.length === 10 ? '+90' + digits : digits);
}

/**
 * Telefon ve tablette wa.me bağlantısı WhatsApp uygulamasına geçer. Bilgisayarda ise araya "Uygulamayı aç" sayfası girer;
 * bu yüzden orada uygulama kendi adresiyle (whatsapp://) doğrudan açılır. iPad kendini Mac olarak tanıttığı için dokunmatiğe de bakılır.
 */
export const OPENS_DESKTOP_APP = !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    && !(/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** WhatsApp'ı bu numaranın sohbetinde açan bağlantı; metin verilirse mesaj hazır yazılmış gelir. Cep numarası değilse null. */
export function whatsAppChat(phone: string | null | undefined, text = ''): string | null {
    const number = toWhatsAppNumber(phone);
    if (!number) return null;
    const message = encodeURIComponent(text);
    return OPENS_DESKTOP_APP ? `whatsapp://send?phone=${number}` + (text && `&text=${message}`)
        : `https://wa.me/${number}` + (text && `?text=${message}`);
}
