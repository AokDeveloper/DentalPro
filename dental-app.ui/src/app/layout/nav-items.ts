/** Ana menü: masaüstü ve iPad'de üst barda, telefonda alttaki menüde aynı sırayla görünür. */
export interface NavItem {
    label: string;
    route: string;
    /** Ana sayfa sadece tam eşleşmede seçili görünür; diğerleri alt sayfalarda da (ör. /patients/create) */
    exact: boolean;
    icon: 'home' | 'appointments' | 'patients' | 'planner';
}

export const NAV_ITEMS: NavItem[] = [
    { label: 'Ana sayfa', route: '/', exact: true, icon: 'home' },
    { label: 'Randevular', route: '/appointments', exact: false, icon: 'appointments' },
    { label: 'Hastalar', route: '/patients', exact: false, icon: 'patients' },
    { label: 'Planlayıcı', route: '/planner', exact: false, icon: 'planner' }
];

/** Yalnızca admin görür. Üst barda ana menünün sonundadır, telefonda alttaki menüde beşinciye yer olmadığı için profil menüsünden açılır. */
export const ADMIN_NAV_ITEM: Omit<NavItem, 'icon'> = { label: 'Yönetici Paneli', route: '/admin', exact: false };
