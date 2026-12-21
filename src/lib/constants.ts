export const SCHOOL_ASSETS = {
  logo: '/src/assets/images/school_logo_cahaya_qurani_1797834575652.jpg',
  heroLobby: '/src/assets/images/hero_campus_lobby_1797834577121.jpg',
  navyBackdrop: '/src/assets/images/navy_geometric_backdrop_1797834576700.jpg',
} as const;

export const BOOTSTRAP_ADMIN_EMAIL = 'adispratiwimuharam@gmail.com';

export const DEFAULT_SCHOOL_SETTINGS = {
  schoolName: 'SDIT/SMPIT Cahaya Qurani',
  foundationName: 'Yayasan Pendidikan Islam Cahaya Qurani',
  levelLabel: 'Sekolah Islam Terpadu',
  welcomeTitle: 'BUKU TAMU DIGITAL',
  welcomeMessage: 'Selamat Datang di Sekolah Kami',
  thankYouMessage:
    'Terima kasih telah berkunjung ke sekolah kami. Semoga kunjungan Anda membawa keberkahan.',
  address: 'Jl. Pendidikan Islam No. 12, Kompleks Cahaya Qurani',
  phone: '085795328990',
  whatsapp: '085795328990',
  email: 'info@cahayaqurani.sch.id',
  website: 'www.cahayaqurani.sch.id',
  operatingHours: 'Senin - Jumat, 07.00 - 15.30 WIB',
  headmasterName: 'Ust. H. Ahmad Fauzi, M.Pd.',
  headmasterNip: 'YPCQ-2015-001',
  logoUrl: SCHOOL_ASSETS.logo,
};

export interface LookupOption {
  id: string;
  name: string;
  order: number;
  active: boolean;
}

export const DEFAULT_CATEGORIES: LookupOption[] = [
  { id: 'orang-tua-wali', name: 'Orang tua/wali murid', order: 1, active: true },
  { id: 'calon-wali-murid', name: 'Calon wali murid', order: 2, active: true },
  { id: 'tamu-umum', name: 'Tamu umum', order: 3, active: true },
  { id: 'dinas-pendidikan', name: 'Dinas pendidikan', order: 4, active: true },
  { id: 'mitra-sekolah', name: 'Mitra sekolah', order: 5, active: true },
  { id: 'alumni', name: 'Alumni', order: 6, active: true },
  { id: 'vendor-supplier', name: 'Vendor/supplier', order: 7, active: true },
  { id: 'lainnya', name: 'Lainnya', order: 8, active: true },
];

export const DEFAULT_PURPOSES: LookupOption[] = [
  { id: 'konsultasi-pendidikan', name: 'Konsultasi pendidikan', order: 1, active: true },
  { id: 'pendaftaran-siswa-baru', name: 'Pendaftaran siswa baru', order: 2, active: true },
  { id: 'bertemu-kepala-sekolah', name: 'Bertemu kepala sekolah', order: 3, active: true },
  { id: 'bertemu-guru-tendik', name: 'Bertemu guru atau tenaga kependidikan', order: 4, active: true },
  { id: 'keperluan-administrasi', name: 'Keperluan administrasi', order: 5, active: true },
  { id: 'kerja-sama', name: 'Kerja sama', order: 6, active: true },
  { id: 'lainnya', name: 'Lainnya', order: 7, active: true },
];

export const VISIT_STATUS_META = {
  menunggu: {
    label: 'Menunggu',
    textClass: 'text-amber-700',
    dotClass: 'bg-amber-500',
    bgClass: 'bg-amber-50',
  },
  diterima: {
    label: 'Diterima',
    textClass: 'text-[#1D63FF]',
    dotClass: 'bg-[#1D63FF]',
    bgClass: 'bg-blue-50',
  },
  selesai: {
    label: 'Selesai',
    textClass: 'text-emerald-700',
    dotClass: 'bg-emerald-600',
    bgClass: 'bg-emerald-50',
  },
} as const;

export const ROLE_LABELS = {
  super_admin: 'Super Admin',
  admin_tu: 'Admin / Tata Usaha',
} as const;

export const VALIDATION_LIMITS = {
  fullName: { min: 2, max: 120 },
  phone: { min: 6, max: 25 },
  institution: { min: 0, max: 140 },
  address: { min: 3, max: 260 },
  personToMeet: { min: 2, max: 120 },
  notes: { min: 3, max: 600 },
  adminNotes: { min: 0, max: 300 },
  photoMaxChars: 75000,
} as const;
