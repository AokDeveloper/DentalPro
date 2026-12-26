/** Sunucudaki TreatmentImageType ile birebir aynı değerler */
export enum TreatmentImageType {
    /** Eski genel kategoriler: yeni fotoğrafta seçilemez, önceden yüklenmiş fotoğraflar için durur */
    LegacyIntraoral = 1,
    LegacyExtraoral = 2,

    XRay = 3,
    Cephalometric = 4,
    Profile = 5,

    ExtraoralFrontalRest = 6,
    ExtraoralFrontalSmile = 7,
    ExtraoralObliqueRest = 8,
    ExtraoralObliqueSmile = 9,
    ExtraoralProfileRest = 10,
    ExtraoralProfileSmile = 11,

    IntraoralFrontal = 12,
    IntraoralRightLateral = 13,
    IntraoralLeftLateral = 14,
    IntraoralMaxillaryOcclusal = 15,
    IntraoralMandibularOcclusal = 16,
    IntraoralRightOverjetOverbite = 17,
    IntraoralLeftOverjetOverbite = 18
}

export interface ImageTypeOption {
    /** Tek başına okunduğunda da anlaşılan tam ad */
    label: string;
    /** Grup başlığının altındaki kısa ad */
    shortLabel: string;
    value: TreatmentImageType;
    /** Eski kategori: yüklemede çıkmaz, karşılaştırmada yalnızca fotoğrafı varsa görünür */
    legacy?: boolean;
}

export interface ImageTypeGroup {
    label: string;
    items: ImageTypeOption[];
}

/** Karşılaştırmalı sunumda kullanılan kategoriler; profil fotoğrafı burada yok */
export const PRESENTATION_IMAGE_GROUPS: ImageTypeGroup[] = [
    {
        label: 'Extraoral',
        items: [
            { label: 'Extraoral Cephe İstirahat', shortLabel: 'Cephe İstirahat', value: TreatmentImageType.ExtraoralFrontalRest },
            { label: 'Extraoral Gülümseme', shortLabel: 'Gülümseme', value: TreatmentImageType.ExtraoralFrontalSmile },
            { label: 'Extraoral 45 Derece İstirahat', shortLabel: '45 Derece İstirahat', value: TreatmentImageType.ExtraoralObliqueRest },
            { label: 'Extraoral 45 Derece Gülümseme', shortLabel: '45 Derece Gülümseme', value: TreatmentImageType.ExtraoralObliqueSmile },
            { label: 'Extraoral Profil İstirahat', shortLabel: 'Profil İstirahat', value: TreatmentImageType.ExtraoralProfileRest },
            { label: 'Extraoral Profil Gülümseme', shortLabel: 'Profil Gülümseme', value: TreatmentImageType.ExtraoralProfileSmile },
            { label: 'Extraoral (eski kayıtlar)', shortLabel: 'Eski kayıtlar', value: TreatmentImageType.LegacyExtraoral, legacy: true }
        ]
    },
    {
        label: 'Intraoral',
        items: [
            { label: 'Intraoral Cephe', shortLabel: 'Cephe', value: TreatmentImageType.IntraoralFrontal },
            { label: 'Intraoral Sağ Lateral', shortLabel: 'Sağ Lateral', value: TreatmentImageType.IntraoralRightLateral },
            { label: 'Intraoral Sol Lateral', shortLabel: 'Sol Lateral', value: TreatmentImageType.IntraoralLeftLateral },
            { label: 'Intraoral Maksiller Okluzal', shortLabel: 'Maksiller Okluzal', value: TreatmentImageType.IntraoralMaxillaryOcclusal },
            { label: 'Intraoral Mandibular Okluzal', shortLabel: 'Mandibular Okluzal', value: TreatmentImageType.IntraoralMandibularOcclusal },
            { label: 'Intraoral Sağ Overjet-Overbite', shortLabel: 'Sağ Overjet-Overbite', value: TreatmentImageType.IntraoralRightOverjetOverbite },
            { label: 'Intraoral Sol Overjet-Overbite', shortLabel: 'Sol Overjet-Overbite', value: TreatmentImageType.IntraoralLeftOverjetOverbite },
            { label: 'Intraoral (eski kayıtlar)', shortLabel: 'Eski kayıtlar', value: TreatmentImageType.LegacyIntraoral, legacy: true }
        ]
    },
    {
        label: 'Diğer',
        items: [
            { label: 'Röntgen (X-Ray)', shortLabel: 'Röntgen', value: TreatmentImageType.XRay },
            { label: 'Sefalometrik (Cephalometric)', shortLabel: 'Sefalometrik', value: TreatmentImageType.Cephalometric }
        ]
    }
];

const PROFILE_OPTION: ImageTypeOption = { label: 'Profil Fotoğrafı', shortLabel: 'Profil Fotoğrafı', value: TreatmentImageType.Profile };

/** Fotoğraf yüklerken seçilebilen kategoriler */
export const UPLOAD_IMAGE_GROUPS: ImageTypeGroup[] = PRESENTATION_IMAGE_GROUPS.map((group, i, all) => ({
    label: group.label,
    items: [...group.items.filter(o => !o.legacy), ...(i === all.length - 1 ? [PROFILE_OPTION] : [])]
}));

export interface TreatmentImage {
    id: string;
    imageUrl: string;
    type: TreatmentImageType;
    createdOn: string;
    /** "2026-12-21" */
    recordDate: string;
    notes: string | null;
}
