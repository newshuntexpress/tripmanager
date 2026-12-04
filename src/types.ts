export type PaymentStatus = 'paid' | 'unpaid';

export type InfoPageKey =
  | 'about'
  | 'contact'
  | 'privacy'
  | 'disclaimer'
  | 'terms'
  | 'sitemap';

export type ActiveView =
  | 'ledger'
  | 'diesel'
  | 'mokhalpha'
  | 'reports'
  | 'settings'
  | 'admin'
  | InfoPageKey;

export type AnnouncementTone = 'info' | 'warning' | 'alert';

export interface AdminUserRecord {
  uid: string;
  email: string;
  role: 'superadmin' | 'admin';
  addedBy: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface SiteConfig {
  id: 'global';
  appBrand: string;
  appSubtitle: string;
  supportEmail: string;
  footerCopyrightPrefix: string;
  footerDomainLabel: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementTone: AnnouncementTone;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  enableGuestMode: boolean;
  enableTripsModule: boolean;
  enableDieselModule: boolean;
  enableMokhalphaModule: boolean;
  enableReportsModule: boolean;
  enableBiometricLogin: boolean;
  enablePwaInstall: boolean;
  showFooter: boolean;
  hiddenFooterPages: InfoPageKey[];
  adsEnabled: boolean;
  adsShowPlaceholders: boolean;
  adsenseClientId: string;
  adTopEnabled: boolean;
  adSlotTopId: string;
  adLedgerEnabled: boolean;
  adSlotLedgerId: string;
  adPublicEnabled: boolean;
  adSlotPublicId: string;
  adFooterEnabled: boolean;
  adSlotFooterId: string;
  updatedBy: string;
}

export interface SitePageContent {
  id: InfoPageKey;
  title: string;
  subtitle: string;
  badgeText: string;
  bodyText: string;
  isHidden: boolean;
  updatedBy: string;
}

export interface SiteVisitorStats {
  id: 'visitors';
  totalVisits: number;
  updatedAtMs?: number;
}

export interface ActiveSessionRecord {
  sessionId: string;
  visitorType: 'driver' | 'guest';
  userUid: string;
  displayName: string;
  activeView: string;
  lastSeenAtMs: number;
}

export const ADMIN_BOOTSTRAP_EMAIL = 'munna.yadav1977@gmail.com';

export type StatusFilter = 'all' | 'paid' | 'unpaid';

export type LedgerFilter = 'all' | 'paid' | 'unpaid' | 'diesel_pending' | 'diesel_settled';

export type TripScope = 'local' | 'international';

export type TripScopeFilter = 'all' | TripScope;

export type DieselStatus = 'pending' | 'settled';

export type DieselFilter = 'all' | 'pending' | 'settled';

export type DieselPaymentMethod = 'company_pump' | 'cash' | 'card' | 'pocket';

export type DieselEntrySource = 'auto' | 'manual';

export type DieselSourceFilter = 'all' | DieselEntrySource;

export interface DieselAutoSettings {
  enabled: boolean;
  localDefaultAmount: number;
  localDefaultLiters: number;
  internationalDefaultAmount: number;
  internationalDefaultLiters: number;
  defaultMethod: DieselPaymentMethod;
}

export interface DieselRecord {
  id: string;
  ownerId: string;
  date: string;
  stationOrRoute: string;
  deliveryNo: string;
  paymentMethod: DieselPaymentMethod;
  totalAmount: number;
  receivedAmount: number;
  remainingAmount: number;
  totalLiters: number;
  receivedLiters: number;
  remainingLiters: number;
  odometerKm: number;
  status: DieselStatus;
  notes: string;
  entrySource?: DieselEntrySource;
  linkedTripId?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface DieselFormValues {
  date: string;
  stationOrRoute: string;
  deliveryNo: string;
  paymentMethod: DieselPaymentMethod;
  totalAmount: number;
  receivedAmount: number;
  totalLiters: number;
  receivedLiters: number;
  odometerKm: number;
  status: DieselStatus;
  notes: string;
  entrySource?: DieselEntrySource;
  linkedTripId?: string;
}

export interface TripRecord {
  id: string;
  ownerId: string;
  date: string;
  offLoadingDate?: string;
  deliveryNo: string;
  tripFrom: string;
  tripTo: string;
  tripScope?: TripScope;
  tripAmount: number;
  amountReceived: number;
  remainingAmount: number;
  mokhalphaDetails: string;
  mokhalphaAmount: number;
  paymentStatus: PaymentStatus;
  deliveryNoteHandedOver?: boolean;
  handoverDate?: string;
  notes: string;
  hasScan: boolean;
  createdAtMs?: number;
  updatedAtMs?: number;
  // Local-only draft field before cloud sync
  localScanDataUrl?: string;
}

export interface TripScan {
  tripId: string;
  ownerId: string;
  imageDataUrl: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';
}

export interface DriverProfile {
  uid: string;
  driverName: string;
  truckPlate: string;
  transportCompany: string;
  phone: string;
  fleetTitle?: string;
  bannerImageUrl?: string;
  avatarImageUrl?: string;
  scrollingTruckImageUrl?: string;
}

export interface TripFormValues {
  date: string;
  offLoadingDate: string;
  deliveryNo: string;
  tripFrom: string;
  tripTo: string;
  tripScope: TripScope;
  tripAmount: number;
  amountReceived: number;
  mokhalphaDetails: string;
  mokhalphaAmount: number;
  paymentStatus: PaymentStatus;
  deliveryNoteHandedOver: boolean;
  handoverDate: string;
  notes: string;
  scanDataUrl: string | null;
  autoSyncDiesel?: boolean;
  dieselStation?: string;
  dieselAmount?: number;
  dieselReceivedAmount?: number;
  dieselLiters?: number;
  dieselReceivedLiters?: number;
  dieselPaymentMethod?: DieselPaymentMethod;
  dieselStatus?: DieselStatus;
}

// Synchronized verbatim with firebase-blueprint.json volumetric constraints
export const VALIDATION_BOUNDS = {
  idMaxLength: 128,
  idPattern: /^[a-zA-Z0-9_\-]+$/,
  datePattern: /^\d{4}-\d{2}-\d{2}$/,
  driverNameMaxLength: 100,
  truckPlateMaxLength: 32,
  transportCompanyMaxLength: 120,
  phoneMaxLength: 32,
  fleetTitleMaxLength: 80,
  bannerImageMaxLength: 250000,
  avatarImageMaxLength: 150000,
  scrollingTruckImageMaxLength: 400000,
  deliveryNoMaxLength: 64,
  cityMaxLength: 100,
  stationMaxLength: 120,
  mokhalphaDetailsMaxLength: 500,
  notesMaxLength: 500,
  imageDataUrlMaxLength: 750000,
  maxCurrencyAmount: 10000000,
  maxLiters: 100000,
  maxOdometerKm: 10000000,
  appBrandMaxLength: 80,
  appSubtitleMaxLength: 160,
  supportEmailMaxLength: 120,
  footerCopyrightPrefixMaxLength: 120,
  footerDomainLabelMaxLength: 80,
  announcementTextMaxLength: 400,
  maintenanceMessageMaxLength: 400,
  pageTitleMaxLength: 100,
  pageSubtitleMaxLength: 300,
  pageBadgeMaxLength: 120,
  pageBodyMaxLength: 15000,
  adminEmailMaxLength: 160,
  adsenseClientIdMaxLength: 40,
  adSlotIdMaxLength: 30,
  adsenseClientIdPattern: /^ca-pub-\d{10,20}$/,
  adSlotIdPattern: /^\d{5,20}$/,
} as const;

export const SAUDI_HUBS = [
  'Riyadh',
  'Jeddah',
  'Dammam',
  'Jubail',
  'Yanbu',
  'Makkah',
  'Madinah',
  'Khobar',
  'King Abdullah Port',
  'Tabuk',
  'Abha',
  'NEOM',
  'Buraidah',
  'Hofuf',
  'Jazan',
  'Al Kharj',
  'Ras Tanura',
] as const;

export const INTERNATIONAL_HUBS = [
  'Dubai (UAE)',
  'Abu Dhabi (UAE)',
  'Jebel Ali (UAE)',
  'Sharjah (UAE)',
  'Manama (Bahrain)',
  'Doha (Qatar)',
  'Kuwait City (Kuwait)',
  'Muscat (Oman)',
  'Sohar (Oman)',
  'Amman (Jordan)',
  'Aqaba (Jordan)',
  'Cairo (Egypt)',
] as const;

export function formatSAR(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-SA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '');
  return cleaned.slice(0, VALIDATION_BOUNDS.idMaxLength) || `trip_${Date.now()}`;
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
