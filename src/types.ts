export type PaymentStatus = 'paid' | 'unpaid';

export type ActiveView = 'ledger' | 'diesel' | 'mokhalpha' | 'reports' | 'settings';

export type StatusFilter = 'all' | 'paid' | 'unpaid';

export type DieselStatus = 'pending' | 'settled';

export type DieselFilter = 'all' | 'pending' | 'settled';

export type DieselPaymentMethod = 'company_pump' | 'cash' | 'card' | 'pocket';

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
}

export interface TripRecord {
  id: string;
  ownerId: string;
  date: string;
  offLoadingDate?: string;
  deliveryNo: string;
  tripFrom: string;
  tripTo: string;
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
  tripAmount: number;
  amountReceived: number;
  mokhalphaDetails: string;
  mokhalphaAmount: number;
  paymentStatus: PaymentStatus;
  deliveryNoteHandedOver: boolean;
  handoverDate: string;
  notes: string;
  scanDataUrl: string | null;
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
