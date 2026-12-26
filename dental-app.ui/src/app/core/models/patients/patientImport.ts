/** Excel dosyasının kontrol ya da kayıt sonucu */
export interface PatientImportResult {
    /** Eklenebilecek, kaydedildiyse eklenmiş hasta sayısı */
    readyCount: number;
    /** Zaten listede olduğu için atlanan satırlar */
    alreadyRegisteredCount: number;
    errors: ImportRowError[];
    supervisors: ImportSupervisor[];
}

export interface ImportRowError {
    /** Excel'deki satır numarası */
    rowNumber: number;
    patientName: string;
    message: string;
}

/** Dosyada yazan bir hoca adı ve eşleştiği danışman, eşleşmediyse null */
export interface ImportSupervisor {
    name: string;
    patientCount: number;
    supervisorId: string | null;
}
