/** Sunucudaki AppointmentStatus ile birebir aynı değerler */
export enum AppointmentStatus {
    Planned = 1,
    Completed = 2,
    Cancelled = 3,
    NoShow = 4
}

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
    [AppointmentStatus.Planned]: 'Planlandı',
    [AppointmentStatus.Completed]: 'Tamamlandı',
    [AppointmentStatus.Cancelled]: 'İptal Edildi',
    [AppointmentStatus.NoShow]: 'Gelmedi'
};

/** İlk WhatsApp mesajının nedeni; sunucudaki FirstMessageReason ile birebir aynı değerler */
export enum FirstMessageReason {
    /** İstenmiyor: mesaj takibinden önce açılmış randevu */
    None = 0,
    Created = 1,
    Moved = 2
}

/** Hastaya gönderilen iki mesaj; sunucudaki AppointmentMessageType ile birebir aynı değerler */
export enum AppointmentMessageType {
    First = 1,
    Reminder = 2
}

export interface Appointment {
    id: string;
    patientId: string;
    patientName: string;
    phoneNumber?: string | null;
    doctorName?: string;
    /** Türkiye yerel saati, ör. "2026-12-22T10:30:00" */
    date: string;
    /** Randevuda yapılacak işlem */
    notes?: string | null;
    status?: AppointmentStatus;
    /** Tamamlama, iptal veya gelmeme notu */
    completionNotes?: string | null;
    /** Dakika (30'un katları) */
    duration?: number;
    isImportant?: boolean;
    firstMessageReason?: FirstMessageReason;
    /** Mesaj için WhatsApp'ın açıldığı an (Türkiye yerel saati); boşsa henüz açılmadı */
    firstMessageOpenedAt?: string | null;
    reminderOpenedAt?: string | null;
}

/** Hastalara gönderilecek mesajların iki takip listesi */
export interface AppointmentMessages {
    /** Randevusu oluşturulmuş, ilk mesajı henüz gönderilmemiş */
    firstMessages: Appointment[];
    /** Randevusuna bir gün kalanlar (hatırlatması açılanlar dahil) */
    tomorrow: Appointment[];
}

export interface AppointmentCreate {
    patientId: string;
    date: string;
    duration: number;
    notes: string;
    isImportant: boolean;
}

/** Durum değişikliğinde gönderilen not */
export interface AppointmentStatusChange {
    id: string;
    completionNotes: string;
}
