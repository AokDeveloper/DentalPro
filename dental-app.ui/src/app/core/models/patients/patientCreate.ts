/** Hasta ekleme ve düzenleme formunun sunucuya gönderdiği bilgiler */
export interface PatientCreate {
    firstName: string;
    lastName: string;
    tckn: string;
    phoneNumber: string;
    /** "2010-04-12" */
    birthDate: string;
    supervisorId: string | null;
    selectedCategoryIds: string[];
    patientNotes: string;
}
