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

export interface Appointment {
    id: string;
    patientId: string;
    patientName: string;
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
