/** Yönetici Paneli'ndeki kullanıcı */
export interface ManagedUser {
    id: string;
    fullName: string;
    email: string;
    /** Eskiden açılmış hesaplarda bilinmez */
    registeredOn: string | null;
    /** Doktor kaydı olmayan kullanıcı giriş yapsa da hasta ve randevu göremez */
    doctor: DoctorDetails | null;
    /** Admin değilse doktordur */
    isAdmin: boolean;
}

export interface ManagedUsers {
    /** Onay bekleyenler, giriş yapamazlar */
    pending: ManagedUser[];
    active: ManagedUser[];
}

/** Kaydı tamamlarken girilen doktor bilgileri */
export interface DoctorDetails {
    firstName: string;
    lastName: string;
    /** Telefon sorulmadan önce açılmış kayıtlarda girilene kadar boştur */
    phoneNumber: string | null;
}
