export interface Supervisor {
    id: string;
    fullName: string;
}

/** Yönetici Paneli'ndeki danışman hoca */
export interface ManagedSupervisor extends Supervisor {
    /** Pasif olan yeni hastalarda seçilemez, daha önce atandığı hastalarda kalır */
    isActive: boolean;
    patientCount: number;
}
