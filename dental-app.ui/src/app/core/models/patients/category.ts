/** Hastalara etiket olarak verilen alt kategori */
export interface SubCategory {
    id: string;
    name: string;
    /** Pasif olan yeni hastalarda seçilemez, daha önce verildiği hastalarda kalır */
    isActive: boolean;
    patientCount: number;
}

export interface Category {
    id: string;
    name: string;
    isActive: boolean;
    items: SubCategory[];
}
