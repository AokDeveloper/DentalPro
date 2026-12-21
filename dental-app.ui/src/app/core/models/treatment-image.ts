/** Sunucudaki TreatmentImageType ile birebir aynı değerler */
export enum TreatmentImageType {
    Intraoral = 1,
    Extraoral = 2,
    XRay = 3,
    Cephalometric = 4,
    Profile = 5
}

/** Karşılaştırmalı sunumda kullanılan açılar; profil fotoğrafı burada yok */
export const PRESENTATION_IMAGE_TYPES: { label: string; value: TreatmentImageType }[] = [
    { label: 'Ağız İçi (Intraoral)', value: TreatmentImageType.Intraoral },
    { label: 'Ağız Dışı / Yüz (Extraoral)', value: TreatmentImageType.Extraoral },
    { label: 'Röntgen (X-Ray)', value: TreatmentImageType.XRay },
    { label: 'Sefalometrik (Cephalometric)', value: TreatmentImageType.Cephalometric }
];

/** Fotoğraf yüklerken seçilebilen türler */
export const UPLOAD_IMAGE_TYPES: { label: string; value: TreatmentImageType }[] = [
    ...PRESENTATION_IMAGE_TYPES,
    { label: 'Profil Fotoğrafı', value: TreatmentImageType.Profile }
];

export interface TreatmentImage {
    id: string;
    imageUrl: string;
    type: TreatmentImageType;
    createdOn: string;
    /** "2026-12-21" */
    recordDate: string;
    notes: string | null;
}
