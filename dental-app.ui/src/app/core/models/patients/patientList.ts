export interface PatientCategory {
    id: string;
    name: string;
}

export interface PatientList {
    id: string;
    fullName: string;
    phoneNumber: string;
    tckn: string;
    /** "2010-04-12" */
    birthDate: string;
    supervisorId: string | null;
    supervisorFullName: string;
    categories: PatientCategory[];
}

export interface PatientDetail {
    id: string;
    firstName: string;
    lastName: string;
    tckn: string;
    phoneNumber: string;
    birthDate: string;
    patientNotes: string | null;
    supervisorFullName: string;
    supervisorId: string | null;
    profilePhotoUrl: string | null;
    profilePhotoId: string | null;
    categories: PatientCategory[];
}

export interface CompletedAppointment {
    id: string;
    date: string;
    completionNotes: string | null;
}

export interface PatientCategoryGroup {
    groupId: string;
    groupName: string;
    items: PatientCategory[];
}
