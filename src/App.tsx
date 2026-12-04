import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Cloud,
  CloudOff,
  FileImage,
  FileText,
  Fingerprint,
  Fuel,
  Check,
  Lock,
  LogIn,
  LogOut,
  MoreVertical,
  Paperclip,
  Pencil,
  Plus,
  ScanFace,
  Search,
  Settings,
  Share2,
  Shield,
  Trash2,
  Truck,
  UserCog,
  X,
} from 'lucide-react';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from './firebase';
import {
  ActiveSessionRecord,
  ActiveView,
  DieselAutoSettings,
  DieselFormValues,
  DieselPaymentMethod,
  DieselRecord,
  DieselStatus,
  DriverProfile,
  InfoPageKey,
  LedgerFilter,
  SiteConfig,
  SitePageContent,
  TripFormValues,
  TripRecord,
  TripScope,
  TripScopeFilter,
  VALIDATION_BOUNDS,
  formatSAR,
  getTodayDateString,
  sanitizeId,
} from './types';
import {
  buildShareSummaryText,
  computeReportSummary,
  generateReportJpegBlob,
  generateReportPdfBlob,
  triggerBlobDownload,
} from './utils/reportExporter';
import { computeDieselSummary } from './utils/dieselExporter';
import { DocumentScannerModal } from './components/DocumentScannerModal';
import { TripDetailDrawer } from './components/TripDetailDrawer';
import { ReportsView } from './components/ReportsView';
import { ProfileModal } from './components/ProfileModal';
import { SettingsView } from './components/SettingsView';
import { DieselLedgerView } from './components/DieselLedgerView';
import { DieselModal } from './components/DieselModal';
import { InfoPagesView, type InfoPageKind } from './components/InfoPagesView';
import { SiteFooter } from './components/SiteFooter';
import { AdminPanelView } from './components/AdminPanelView';
import { GoogleAdSlot } from './components/GoogleAdSlot';
import { AttachmentPreview } from './components/AttachmentPreview';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { BiometricAuthCard } from './components/BiometricAuthCard';
import { useLanguage } from './i18n/LanguageContext';
import { getAttachmentMimeType, isPdfDataUrl } from './utils/pdfRenderer';
import {
  DEFAULT_SITE_CONFIG,
  isVerifiedBootstrappedEmail,
  normalizeSiteConfig,
  sanitizeSitePagePayload,
} from './utils/siteConfig';
import {
  authenticateBiometricPasskey,
  checkBiometricSupport,
  getBiometricLockOnOpen,
  getStoredBiometricPasskeys,
  registerBiometricPasskey,
  removeBiometricPasskey,
  setBiometricLockOnOpen,
  syncBiometricPasskeysWithServer,
  type BiometricPasskeyRecord,
  type BiometricSupportInfo,
} from './utils/webauthn';

const DEFAULT_TRUCK_IMAGE_SRC = '/assets/aistudio/Screenshot_2026-11-28_184105_2a1d3a7d.png';
const HIGHWAY_BANNER_SRC = DEFAULT_TRUCK_IMAGE_SRC;
const DEFAULT_SCROLLING_TRUCK_SRC = DEFAULT_TRUCK_IMAGE_SRC;
const DRIVER_AVATAR_SRC = '/src/assets/images/saudi_driver_avatar_1795722554617.jpg';

function getInitialPublicPageFromLocation(): InfoPageKind | null {
  if (typeof window === 'undefined') return null;
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  const param = new URLSearchParams(window.location.search).get('page')?.toLowerCase() ?? '';
  const target = param || path;
  if (target === '/about' || target === '/about-us' || target === 'about') return 'about';
  if (target === '/contact' || target === '/contact-us' || target === 'contact') return 'contact';
  if (target === '/privacy' || target === '/privacy-policy' || target === 'privacy') return 'privacy';
  if (target === '/disclaimer' || target === 'disclaimer') return 'disclaimer';
  if (target === '/terms' || target === '/terms-and-conditions' || target === 'terms') return 'terms';
  if (target === '/sitemap' || target === 'sitemap') return 'sitemap';
  return null;
}

function isAdminRouteRequested(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  const param = new URLSearchParams(window.location.search).get('page')?.toLowerCase() ?? '';
  const hash = window.location.hash.toLowerCase();
  return path === '/admin' || param === 'admin' || hash === '#admin';
}

function isInfoPageKind(view: ActiveView): view is InfoPageKind {
  return (
    view === 'about' ||
    view === 'contact' ||
    view === 'privacy' ||
    view === 'disclaimer' ||
    view === 'terms' ||
    view === 'sitemap'
  );
}

function createFreshProfile(uid = 'guest', displayName = 'New Driver'): DriverProfile {
  return {
    uid,
    driverName: displayName,
    truckPlate: '',
    transportCompany: '',
    phone: '',
    fleetTitle: 'Saudi Fleet Logistics',
    bannerImageUrl: '',
    avatarImageUrl: '',
    scrollingTruckImageUrl: '',
  };
}

const DEFAULT_DIESEL_AUTO_SETTINGS: DieselAutoSettings = {
  enabled: true,
  localDefaultAmount: 350,
  localDefaultLiters: 550,
  internationalDefaultAmount: 700,
  internationalDefaultLiters: 1100,
  defaultMethod: 'company_pump',
};

function loadDieselAutoSettings(uid?: string | null): DieselAutoSettings {
  if (typeof window === 'undefined') return DEFAULT_DIESEL_AUTO_SETTINGS;
  try {
    const raw = window.localStorage.getItem(`mfm_diesel_auto_${uid || 'guest'}`);
    if (!raw) return DEFAULT_DIESEL_AUTO_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<DieselAutoSettings>;
    const validMethods: DieselPaymentMethod[] = ['company_pump', 'cash', 'card', 'pocket'];
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      localDefaultAmount: Math.max(0, Number(parsed.localDefaultAmount ?? 350) || 0),
      localDefaultLiters: Math.max(0, Number(parsed.localDefaultLiters ?? 550) || 0),
      internationalDefaultAmount: Math.max(
        0,
        Number(parsed.internationalDefaultAmount ?? 700) || 0
      ),
      internationalDefaultLiters: Math.max(
        0,
        Number(parsed.internationalDefaultLiters ?? 1100) || 0
      ),
      defaultMethod: validMethods.includes(parsed.defaultMethod as DieselPaymentMethod)
        ? (parsed.defaultMethod as DieselPaymentMethod)
        : 'company_pump',
    };
  } catch {
    return DEFAULT_DIESEL_AUTO_SETTINGS;
  }
}

function getOrCreateTabSessionId(): string {
  const fallback = sanitizeId(`sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  if (typeof window === 'undefined') return fallback;
  try {
    const existing = window.sessionStorage.getItem('mfm_tab_session_id');
    if (existing && VALIDATION_BOUNDS.idPattern.test(existing)) {
      return existing;
    }
    window.sessionStorage.setItem('mfm_tab_session_id', fallback);
    return fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const { t } = useLanguage();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [guestMode, setGuestMode] = useState(false);

  const [cloudTrips, setCloudTrips] = useState<TripRecord[]>([]);
  const [localTrips, setLocalTrips] = useState<TripRecord[]>([]);
  const [loadingTrips, setLoadingTrips] = useState(true);

  const [cloudDieselLogs, setCloudDieselLogs] = useState<DieselRecord[]>([]);
  const [localDieselLogs, setLocalDieselLogs] = useState<DieselRecord[]>([]);
  const [loadingDieselLogs, setLoadingDieselLogs] = useState(true);
  const [dieselModalOpen, setDieselModalOpen] = useState(false);
  const [editingDiesel, setEditingDiesel] = useState<DieselRecord | null>(null);
  const [prefillDieselTrip, setPrefillDieselTrip] = useState<TripRecord | null>(null);
  const [dieselAutoSettings, setDieselAutoSettings] = useState<DieselAutoSettings>(() =>
    loadDieselAutoSettings('guest')
  );

  const [profile, setProfile] = useState<DriverProfile>(() => createFreshProfile());
  const [bannerImgFailed, setBannerImgFailed] = useState(false);
  const [avatarImgFailed, setAvatarImgFailed] = useState(false);
  const [scrollingTruckImgFailed, setScrollingTruckImgFailed] = useState(false);

  const [adminRouteRequested, setAdminRouteRequested] = useState<boolean>(() =>
    isAdminRouteRequested()
  );
  const [activeView, setActiveView] = useState<ActiveView>(() => {
    if (isAdminRouteRequested()) return 'admin';
    const initialPublic = getInitialPublicPageFromLocation();
    return initialPublic ?? 'ledger';
  });
  const [publicInfoPage, setPublicInfoPage] = useState<InfoPageKind | null>(() =>
    getInitialPublicPageFromLocation()
  );
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [pageOverrides, setPageOverrides] = useState<Partial<Record<InfoPageKey, SitePageContent>>>({});
  const [hasAdminDoc, setHasAdminDoc] = useState(false);
  const [adminCheckDone, setAdminCheckDone] = useState(false);
  const [visitorCount, setVisitorCount] = useState<number | null>(null);
  const [activeSessionDocs, setActiveSessionDocs] = useState<ActiveSessionRecord[]>([]);
  const [presenceNowMs, setPresenceNowMs] = useState(() => Date.now());
  const tabSessionIdRef = useRef<string>(getOrCreateTabSessionId());
  const visitIncrementedRef = useRef(false);
  const [adminTargetTab, setAdminTargetTab] = useState<'overview' | 'pages' | 'settings'>('overview');
  const [adminTargetCmsPage, setAdminTargetCmsPage] = useState<InfoPageKey>('about');
  const [statusFilter, setStatusFilter] = useState<LedgerFilter>('all');
  const [scopeFilter, setScopeFilter] = useState<TripScopeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [editingFleetTitle, setEditingFleetTitle] = useState(false);
  const [fleetTitleDraft, setFleetTitleDraft] = useState('');
  const [confirmDeleteTripId, setConfirmDeleteTripId] = useState<string | null>(null);

  const [siteQuickEditOpen, setSiteQuickEditOpen] = useState(false);
  const [siteQuickSaving, setSiteQuickSaving] = useState(false);
  const [siteQuickBrand, setSiteQuickBrand] = useState(DEFAULT_SITE_CONFIG.appBrand);
  const [siteQuickSubtitle, setSiteQuickSubtitle] = useState(DEFAULT_SITE_CONFIG.appSubtitle);
  const [siteQuickSupportEmail, setSiteQuickSupportEmail] = useState(DEFAULT_SITE_CONFIG.supportEmail);
  const [siteQuickAnnouncementEnabled, setSiteQuickAnnouncementEnabled] = useState(false);
  const [siteQuickAnnouncementText, setSiteQuickAnnouncementText] = useState('');
  const [siteQuickCopyrightPrefix, setSiteQuickCopyrightPrefix] = useState(
    DEFAULT_SITE_CONFIG.footerCopyrightPrefix
  );
  const [siteQuickDomainLabel, setSiteQuickDomainLabel] = useState(
    DEFAULT_SITE_CONFIG.footerDomainLabel
  );

  const [scannerOpen, setScannerOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<TripRecord | null>(null);
  const [editingScanUrl, setEditingScanUrl] = useState<string | null>(null);

  const [selectedTrip, setSelectedTrip] = useState<TripRecord | null>(null);
  const [selectedScanUrl, setSelectedScanUrl] = useState<string | null>(null);
  const [loadingSelectedScan, setLoadingSelectedScan] = useState(false);

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [quickExportMessage, setQuickExportMessage] = useState('');
  const [syncMessage, setSyncMessage] = useState('');
  const [selectedTripIds, setSelectedTripIds] = useState<Set<string>>(new Set());
  const [bulkHandoverDate, setBulkHandoverDate] = useState(getTodayDateString());
  const [bulkHandoverBusy, setBulkHandoverBusy] = useState(false);
  const [handoverToggleBusyId, setHandoverToggleBusyId] = useState<string | null>(null);

  // WebAuthn Biometric Authentication state (session Bearer token held strictly in memory)
  const [biometricToken, setBiometricToken] = useState<string | null>(null);
  const biometricTokenRef = useRef<string | null>(null);
  const [biometricVerifiedCred, setBiometricVerifiedCred] = useState<BiometricPasskeyRecord | null>(null);
  const [enrolledPasskeys, setEnrolledPasskeys] = useState<BiometricPasskeyRecord[]>(() =>
    getStoredBiometricPasskeys()
  );
  const [biometricLockOnOpen, setBiometricLockOnOpenState] = useState<boolean>(() =>
    getBiometricLockOnOpen()
  );
  const [biometricLocked, setBiometricLocked] = useState<boolean>(() => {
    const stored = getStoredBiometricPasskeys();
    return getBiometricLockOnOpen() && stored.length > 0;
  });
  const [biometricSupport, setBiometricSupport] = useState<BiometricSupportInfo>({
    supported: false,
    platformAvailable: false,
    secureContext: false,
    inIframe: false,
  });
  const [biometricBusy, setBiometricBusy] = useState(false);
  const [biometricError, setBiometricError] = useState('');

  const cloudSectionRef = useRef<HTMLDivElement | null>(null);
  const scanCacheRef = useRef<Record<string, string>>({});
  const inFlightScanIdsRef = useRef<Set<string>>(new Set());
  const [scanPreviewMap, setScanPreviewMap] = useState<Record<string, string>>({});

  useEffect(() => {
    biometricTokenRef.current = biometricToken;
  }, [biometricToken]);

  useEffect(() => {
    let active = true;
    void checkBiometricSupport().then((info) => {
      if (active) setBiometricSupport(info);
    });
    void syncBiometricPasskeysWithServer().then((synced) => {
      if (!active) return;
      setEnrolledPasskeys(synced);
      if (synced.length === 0) {
        setBiometricLockOnOpenState(false);
        setBiometricLocked(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const effectiveEmail =
    user?.email || user?.providerData?.find((p) => Boolean(p?.email))?.email || '';
  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      (isVerifiedBootstrappedEmail(effectiveEmail, user.emailVerified) || hasAdminDoc)
  );

  useEffect(() => {
    if (!authReady) {
      setAdminCheckDone(false);
      return;
    }
    if (!user || !user.emailVerified) {
      setHasAdminDoc(false);
      setAdminCheckDone(true);
      return;
    }
    if (isVerifiedBootstrappedEmail(effectiveEmail, user.emailVerified)) {
      setAdminCheckDone(true);
    } else {
      setAdminCheckDone(false);
    }
    const adminRef = doc(db, 'admins', user.uid);
    const unsub = onSnapshot(
      adminRef,
      (snap) => {
        setHasAdminDoc(snap.exists());
        setAdminCheckDone(true);
      },
      () => {
        setHasAdminDoc(false);
        setAdminCheckDone(true);
      }
    );
    return () => unsub();
  }, [authReady, user, effectiveEmail]);

  // Public Visitor Count Listener (readable by everyone for footer display)
  useEffect(() => {
    const statsRef = doc(db, 'siteStats', 'visitors');
    const unsub = onSnapshot(
      statsRef,
      (snap) => {
        if (snap.exists()) {
          const val = Number(snap.data()?.totalVisits ?? 0);
          setVisitorCount(Number.isFinite(val) && val >= 0 ? val : 0);
        } else {
          setVisitorCount(0);
        }
      },
      () => {
        // Ignore offline errors quietly
      }
    );
    return () => unsub();
  }, []);

  // Increment Visitor Count once per browser session (STRICTLY EXCLUDES ADMIN)
  useEffect(() => {
    if (!authReady || !adminCheckDone || isAdmin || adminRouteRequested) return;
    if (visitIncrementedRef.current) return;
    try {
      if (typeof window !== 'undefined' && window.sessionStorage.getItem('mfm_visit_counted_v1') === '1') {
        visitIncrementedRef.current = true;
        return;
      }
    } catch {
      // Ignore storage access restrictions
    }

    const timer = window.setTimeout(() => {
      if (visitIncrementedRef.current) return;
      visitIncrementedRef.current = true;
      try {
        if (typeof window !== 'undefined') {
          window.sessionStorage.setItem('mfm_visit_counted_v1', '1');
        }
      } catch {
        // Ignore storage errors
      }
      const statsRef = doc(db, 'siteStats', 'visitors');
      void runTransaction(db, async (tx) => {
        const snap = await tx.get(statsRef);
        if (snap.exists()) {
          const prev = Math.max(0, Math.floor(Number(snap.data()?.totalVisits ?? 0) || 0));
          tx.update(statsRef, {
            totalVisits: prev + 1,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(statsRef, {
            id: 'visitors',
            totalVisits: 1,
            updatedAt: serverTimestamp(),
          });
        }
      }).catch(() => {
        // Silently ignore if offline or rules deny
      });
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [authReady, adminCheckDone, isAdmin, adminRouteRequested]);

  // Live Active User Presence Heartbeat (non-admin drivers & guests only; admin excluded)
  useEffect(() => {
    if (!authReady || !adminCheckDone) return;
    const sessionId = tabSessionIdRef.current;
    const sessionRef = doc(db, 'activeSessions', sessionId);

    if (isAdmin) {
      // Ensure admin tab is never listed as an active user
      void deleteDoc(sessionRef).catch(() => {});
      return;
    }

    const currentScreen =
      !user && !guestMode ? (publicInfoPage || 'landing') : activeView;
    const displayLabel = (
      user
        ? profile.driverName || user.displayName || 'Driver'
        : guestMode
        ? 'Guest Driver'
        : 'Visitor'
    )
      .trim()
      .slice(0, 100) || 'Visitor';

    const sendHeartbeat = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void setDoc(sessionRef, {
        sessionId,
        visitorType: user ? 'driver' : 'guest',
        userUid: user ? user.uid : '',
        displayName: displayLabel,
        activeView: String(currentScreen).slice(0, 40),
        lastSeenAtMs: Date.now(),
        updatedAt: serverTimestamp(),
      }).catch(() => {
        // Silently ignore offline/transient errors
      });
    };

    const initialTimer = window.setTimeout(sendHeartbeat, 800);
    const intervalId = window.setInterval(sendHeartbeat, 45000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        sendHeartbeat();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [
    authReady,
    adminCheckDone,
    isAdmin,
    user,
    guestMode,
    publicInfoPage,
    activeView,
    profile.driverName,
  ]);

  // Admin-Only Live Online Users Listener (never exposed to regular users or guests)
  useEffect(() => {
    if (!isAdmin) {
      setActiveSessionDocs([]);
      return;
    }
    const q = query(
      collection(db, 'activeSessions'),
      orderBy('lastSeenAtMs', 'desc'),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: ActiveSessionRecord[] = [];
        snap.forEach((d) => {
          const data = d.data() as Partial<ActiveSessionRecord>;
          if (data?.sessionId) {
            list.push({
              sessionId: String(data.sessionId),
              visitorType: data.visitorType === 'driver' ? 'driver' : 'guest',
              userUid: String(data.userUid ?? ''),
              displayName: String(data.displayName ?? 'Visitor'),
              activeView: String(data.activeView ?? 'ledger'),
              lastSeenAtMs: Number(data.lastSeenAtMs ?? 0),
            });
          }
        });
        setActiveSessionDocs(list);
        setPresenceNowMs(Date.now());
      },
      () => {
        setActiveSessionDocs([]);
      }
    );
    const tickId = window.setInterval(() => {
      setPresenceNowMs(Date.now());
    }, 15000);
    return () => {
      unsub();
      window.clearInterval(tickId);
    };
  }, [isAdmin]);

  const onlineUsers = useMemo(
    () =>
      isAdmin
        ? activeSessionDocs.filter((s) => presenceNowMs - s.lastSeenAtMs <= 120000)
        : [],
    [isAdmin, activeSessionDocs, presenceNowMs]
  );

  useEffect(() => {
    const configRef = doc(db, 'siteConfig', 'global');
    const unsub = onSnapshot(
      configRef,
      (snap) => {
        if (snap.exists()) {
          setSiteConfig(normalizeSiteConfig(snap.data() as Partial<SiteConfig>));
        } else {
          setSiteConfig(DEFAULT_SITE_CONFIG);
        }
      },
      () => {
        // Fallback silently to default config if offline
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const pagesQuery = isAdmin
      ? collection(db, 'sitePages')
      : query(collection(db, 'sitePages'), where('isHidden', '==', false));
    const unsub = onSnapshot(
      pagesQuery,
      (snap) => {
        const next: Partial<Record<InfoPageKey, SitePageContent>> = {};
        snap.forEach((d) => {
          const data = d.data() as SitePageContent;
          if (data?.id) {
            next[data.id] = data;
          }
        });
        setPageOverrides(next);
      },
      () => {
        // Fallback cleanly to default pages
      }
    );
    return () => unsub();
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin && adminRouteRequested) {
      setActiveView('admin');
      return;
    }
    if (!isAdmin && activeView === 'admin') {
      setActiveView('ledger');
    }
  }, [isAdmin, activeView, adminRouteRequested]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      // Always reset cached state when switching accounts or signing out
      scanCacheRef.current = {};
      inFlightScanIdsRef.current.clear();
      setScanPreviewMap({});
      setSelectedTrip(null);
      setSelectedScanUrl(null);
      setEditingTrip(null);
      setEditingScanUrl(null);
      setScannerOpen(false);
      setEditingDiesel(null);
      setPrefillDieselTrip(null);
      setDieselModalOpen(false);
      setProfileModalOpen(false);
      setSearchQuery('');
      setStatusFilter('all');
      setActiveView(
        isAdminRouteRequested() ? 'admin' : getInitialPublicPageFromLocation() ?? 'ledger'
      );
      setSelectedTripIds(new Set());
      setSyncMessage('');

      setUser(firebaseUser);
      setAuthReady(true);

      if (!firebaseUser) {
        setCloudTrips([]);
        setCloudDieselLogs([]);
        setProfile(createFreshProfile());
        setLoadingTrips(false);
        setLoadingDieselLogs(false);
      } else {
        setGuestMode(false);
        setLocalTrips([]);
        setCloudTrips([]);
        setLocalDieselLogs([]);
        setCloudDieselLogs([]);
        if (
          getBiometricLockOnOpen() &&
          getStoredBiometricPasskeys().length > 0 &&
          !biometricTokenRef.current
        ) {
          setBiometricLocked(true);
        }
        setProfile(
          createFreshProfile(
            firebaseUser.uid,
            firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'New Driver'
          )
        );
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;

    setLoadingTrips(true);
    const tripsPath = `users/${user.uid}/trips`;
    const tripsQuery = query(
      collection(db, tripsPath),
      where('ownerId', '==', user.uid)
    );

    const unsubTrips = onSnapshot(
      tripsQuery,
      (snapshot) => {
        const next: TripRecord[] = snapshot.docs
          .map((docSnap) => {
            const data = docSnap.data();
            return {
              id: String(data.id ?? docSnap.id),
              ownerId: String(data.ownerId ?? user.uid),
              date: String(data.date ?? ''),
              offLoadingDate: data.offLoadingDate ? String(data.offLoadingDate) : '',
              deliveryNo: String(data.deliveryNo ?? ''),
              tripFrom: String(data.tripFrom ?? ''),
              tripTo: String(data.tripTo ?? ''),
              tripScope: (data.tripScope === 'international' ? 'international' : 'local') as TripScope,
              tripAmount: Number(data.tripAmount ?? 0),
              amountReceived: Number(data.amountReceived ?? 0),
              remainingAmount: Number(data.remainingAmount ?? 0),
              mokhalphaDetails: String(data.mokhalphaDetails ?? ''),
              mokhalphaAmount: Number(data.mokhalphaAmount ?? 0),
              paymentStatus: (data.paymentStatus === 'paid' ? 'paid' : 'unpaid') as 'paid' | 'unpaid',
              deliveryNoteHandedOver: Boolean(data.deliveryNoteHandedOver),
              handoverDate: data.handoverDate ? String(data.handoverDate) : '',
              notes: String(data.notes ?? ''),
              hasScan: Boolean(data.hasScan),
            };
          })
          .sort((a, b) => b.date.localeCompare(a.date) || b.deliveryNo.localeCompare(a.deliveryNo));
        setCloudTrips(next);
        setLoadingTrips(false);

        setSelectedTrip((prev) =>
          prev ? next.find((item) => item.id === prev.id) ?? null : null
        );
      },
      (error) => {
        setLoadingTrips(false);
        handleFirestoreError(error, OperationType.LIST, tripsPath);
      }
    );

    const profilePath = `users/${user.uid}/profile/info`;
    const profileRef = doc(db, 'users', user.uid, 'profile', 'info');
    let initializedNewProfile = false;

    const unsubProfile = onSnapshot(
      profileRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setBannerImgFailed(false);
          setAvatarImgFailed(false);
          setScrollingTruckImgFailed(false);
          setProfile({
            uid: user.uid,
            driverName: String(data.driverName ?? (user.displayName || 'New Driver')),
            truckPlate: String(data.truckPlate ?? ''),
            transportCompany: String(data.transportCompany ?? ''),
            phone: String(data.phone ?? ''),
            fleetTitle:
              data.fleetTitle !== undefined ? String(data.fleetTitle) : 'Saudi Fleet Logistics',
            bannerImageUrl: data.bannerImageUrl ? String(data.bannerImageUrl) : '',
            avatarImageUrl: data.avatarImageUrl ? String(data.avatarImageUrl) : '',
            scrollingTruckImageUrl: data.scrollingTruckImageUrl
              ? String(data.scrollingTruckImageUrl)
              : '',
          });
        } else {
          const defaultName = (
            user.displayName ||
            user.email?.split('@')[0] ||
            'New Driver'
          ).slice(0, VALIDATION_BOUNDS.driverNameMaxLength);

          setProfile(createFreshProfile(user.uid, defaultName));

          // Provision a clean profile document for every brand-new user account
          if (!initializedNewProfile && user.emailVerified) {
            initializedNewProfile = true;
            void setDoc(profileRef, {
              uid: user.uid,
              driverName: defaultName,
              truckPlate: '',
              transportCompany: '',
              phone: '',
              fleetTitle: 'Saudi Fleet Logistics',
              bannerImageUrl: '',
              avatarImageUrl: '',
              scrollingTruckImageUrl: '',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }).catch((err) => {
              handleFirestoreError(err, OperationType.CREATE, profilePath);
            });
          }
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, profilePath);
      }
    );

    setLoadingDieselLogs(true);
    const dieselPath = `users/${user.uid}/dieselLogs`;
    const dieselQuery = query(
      collection(db, dieselPath),
      where('ownerId', '==', user.uid)
    );

    const unsubDiesel = onSnapshot(
      dieselQuery,
      (snapshot) => {
        const validMethods = new Set<DieselPaymentMethod>([
          'company_pump',
          'cash',
          'card',
          'pocket',
        ]);
        const next: DieselRecord[] = snapshot.docs
          .map((docSnap) => {
            const data = docSnap.data();
            const pm = String(data.paymentMethod ?? 'company_pump') as DieselPaymentMethod;
            return {
              id: String(data.id ?? docSnap.id),
              ownerId: String(data.ownerId ?? user.uid),
              date: String(data.date ?? ''),
              stationOrRoute: String(data.stationOrRoute ?? ''),
              deliveryNo: String(data.deliveryNo ?? ''),
              paymentMethod: validMethods.has(pm) ? pm : 'company_pump',
              totalAmount: Number(data.totalAmount ?? 0),
              receivedAmount: Number(data.receivedAmount ?? 0),
              remainingAmount: Number(data.remainingAmount ?? 0),
              totalLiters: Number(data.totalLiters ?? 0),
              receivedLiters: Number(data.receivedLiters ?? 0),
              remainingLiters: Number(data.remainingLiters ?? 0),
              odometerKm: Number(data.odometerKm ?? 0),
              status: (data.status === 'settled' ? 'settled' : 'pending') as 'pending' | 'settled',
              notes: String(data.notes ?? ''),
              entrySource: (data.entrySource === 'auto' || docSnap.id.startsWith('auto_')
                ? 'auto'
                : 'manual') as 'auto' | 'manual',
              linkedTripId: String(data.linkedTripId ?? ''),
            };
          })
          .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
        setCloudDieselLogs(next);
        setLoadingDieselLogs(false);
        setEditingDiesel((prev) =>
          prev ? next.find((item) => item.id === prev.id) ?? null : null
        );
      },
      (error) => {
        setLoadingDieselLogs(false);
        handleFirestoreError(error, OperationType.LIST, dieselPath);
      }
    );

    return () => {
      unsubTrips();
      unsubProfile();
      unsubDiesel();
    };
  }, [authReady, user]);

  useEffect(() => {
    setDieselAutoSettings(loadDieselAutoSettings(user?.uid));
  }, [user?.uid]);

  const handleUpdateDieselAutoSettings = (next: DieselAutoSettings) => {
    setDieselAutoSettings(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(
          `mfm_diesel_auto_${user?.uid || 'guest'}`,
          JSON.stringify(next)
        );
      } catch {
        // Ignore storage quota issues
      }
    }
  };

  const trips = user ? cloudTrips : localTrips;
  const dieselLogs = user ? cloudDieselLogs : localDieselLogs;

  const fetchScanForTrip = useCallback(
    async (trip: TripRecord): Promise<string | null> => {
      if (trip.localScanDataUrl) return trip.localScanDataUrl;
      if (scanCacheRef.current[trip.id]) return scanCacheRef.current[trip.id];
      if (!user || !trip.hasScan) return null;

      const scanPath = `users/${user.uid}/tripScans/${trip.id}`;
      try {
        const snap = await getDoc(doc(db, 'users', user.uid, 'tripScans', trip.id));
        if (snap.exists()) {
          const dataUrl = String(snap.data().imageDataUrl ?? '');
          if (dataUrl) {
            scanCacheRef.current[trip.id] = dataUrl;
            setScanPreviewMap((prev) =>
              prev[trip.id] === dataUrl ? prev : { ...prev, [trip.id]: dataUrl }
            );
            return dataUrl;
          }
        }
        return null;
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, scanPath);
      }
    },
    [user]
  );

  const handleOpenInspector = async (trip: TripRecord) => {
    setSelectedTrip(trip);
    setSelectedScanUrl(null);
    if (trip.hasScan || trip.localScanDataUrl) {
      setLoadingSelectedScan(true);
      try {
        const url = await fetchScanForTrip(trip);
        setSelectedScanUrl(url);
      } finally {
        setLoadingSelectedScan(false);
      }
    }
  };

  const handleOpenCreateModal = () => {
    setEditingTrip(null);
    setEditingScanUrl(null);
    setScannerOpen(true);
  };

  const handleOpenEditModal = async (trip: TripRecord) => {
    setSelectedTrip(null);
    setEditingTrip(trip);
    if (trip.hasScan || trip.localScanDataUrl) {
      const url = await fetchScanForTrip(trip);
      setEditingScanUrl(url);
    } else {
      setEditingScanUrl(null);
    }
    setScannerOpen(true);
  };

  const handleSignInGoogle = async () => {
    setAuthLoading(true);
    setAuthError('');
    try {
      googleProvider.setCustomParameters(
        biometricVerifiedCred?.email
          ? { prompt: 'select_account', login_hint: biometricVerifiedCred.email }
          : { prompt: 'select_account' }
      );
      await signInWithPopup(auth, googleProvider);
      setBiometricLocked(false);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to complete Google sign-in.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSwitchAccount = async () => {
    setAuthLoading(true);
    setAuthError('');
    try {
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      await signOut(auth);
      await signInWithPopup(auth, googleProvider);
      setBiometricLocked(false);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to switch Google account.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (user && !isAdmin) {
      void deleteDoc(doc(db, 'activeSessions', tabSessionIdRef.current)).catch(() => {});
    }
    setGuestMode(false);
    setBiometricLocked(false);
    setBiometricToken(null);
    setBiometricVerifiedCred(null);
    setBiometricError('');
    setLocalTrips([]);
    setLocalDieselLogs([]);
    setEditingDiesel(null);
    setPrefillDieselTrip(null);
    setDieselModalOpen(false);
    setProfile(createFreshProfile());
    await signOut(auth);
  };

  const handleStartGuestSession = () => {
    setBiometricLocked(false);
    setBiometricError('');
    setLocalTrips([]);
    setLocalDieselLogs([]);
    setProfile(createFreshProfile('guest', 'Guest Driver'));
    setGuestMode(true);
  };

  const handleBiometricSetupFromLogin = async (driverLabel: string) => {
    setBiometricBusy(true);
    setBiometricError('');
    try {
      const result = await registerBiometricPasskey({
        displayName: driverLabel || 'Fleet Driver',
        authMode: 'biometric',
        inIframe: biometricSupport.inIframe,
        iframeNotice: t.biometricIframeNotice,
      });
      setBiometricToken(result.token);
      setBiometricVerifiedCred(result.credential);
      setEnrolledPasskeys(getStoredBiometricPasskeys());
      setBiometricLockOnOpen(true);
      setBiometricLockOnOpenState(true);
      setBiometricLocked(false);
      setLocalTrips([]);
      setLocalDieselLogs([]);
      setProfile(createFreshProfile(result.credential.userId, result.credential.displayName));
      setGuestMode(true);
    } catch (err) {
      setBiometricError(err instanceof Error ? err.message : 'Biometric setup failed.');
    } finally {
      setBiometricBusy(false);
    }
  };

  const handleBiometricAuthenticate = async (credentialIds?: string[]) => {
    setBiometricBusy(true);
    setBiometricError('');
    try {
      const result = await authenticateBiometricPasskey({
        credentialIds,
        inIframe: biometricSupport.inIframe,
        iframeNotice: t.biometricIframeNotice,
      });
      setBiometricToken(result.token);
      setBiometricVerifiedCred(result.credential);
      setEnrolledPasskeys(getStoredBiometricPasskeys());
      setBiometricLocked(false);
      if (!user) {
        setLocalTrips([]);
        setLocalDieselLogs([]);
        setProfile(createFreshProfile(result.credential.userId, result.credential.displayName));
        setGuestMode(true);
      }
    } catch (err) {
      setEnrolledPasskeys(getStoredBiometricPasskeys());
      setBiometricError(err instanceof Error ? err.message : 'Biometric verification failed.');
    } finally {
      setBiometricBusy(false);
    }
  };

  const handleRegisterBiometricInSettings = async () => {
    setBiometricBusy(true);
    setBiometricError('');
    try {
      const result = await registerBiometricPasskey({
        displayName: profile.driverName || user?.displayName || 'Fleet Driver',
        email: user?.email || '',
        userId: user?.uid || profile.uid || undefined,
        authMode: user ? 'google' : 'biometric',
        inIframe: biometricSupport.inIframe,
        iframeNotice: t.biometricIframeNotice,
      });
      setBiometricToken(result.token);
      setBiometricVerifiedCred(result.credential);
      setEnrolledPasskeys(getStoredBiometricPasskeys());
      setBiometricLockOnOpen(true);
      setBiometricLockOnOpenState(true);
      setSyncMessage(t.biometricVerifiedBadge);
      setTimeout(() => setSyncMessage(''), 3000);
    } catch (err) {
      setBiometricError(err instanceof Error ? err.message : 'Unable to register biometric passkey.');
    } finally {
      setBiometricBusy(false);
    }
  };

  const handleRemoveBiometricPasskey = async (credentialId: string) => {
    setBiometricBusy(true);
    setBiometricError('');
    try {
      const remaining = await removeBiometricPasskey(credentialId, biometricToken);
      setEnrolledPasskeys(remaining);
      if (remaining.length === 0) {
        setBiometricLockOnOpenState(false);
        setBiometricLocked(false);
        setBiometricToken(null);
        setBiometricVerifiedCred(null);
      }
    } catch (err) {
      setBiometricError(err instanceof Error ? err.message : 'Unable to remove biometric passkey.');
    } finally {
      setBiometricBusy(false);
    }
  };

  const handleToggleBiometricLockOnOpen = (enabled: boolean) => {
    setBiometricLockOnOpen(enabled);
    setBiometricLockOnOpenState(enabled);
  };

  const handleLockAppNow = () => {
    setBiometricToken(null);
    setBiometricError('');
    setBiometricLocked(true);
  };

  const handleSaveProfile = async (nextProfile: DriverProfile) => {
    const cleanFleetTitle = (
      nextProfile.fleetTitle !== undefined ? nextProfile.fleetTitle : profile.fleetTitle ?? ''
    )
      .trim()
      .slice(0, VALIDATION_BOUNDS.fleetTitleMaxLength);
    const cleanBannerUrl = (
      nextProfile.bannerImageUrl !== undefined
        ? nextProfile.bannerImageUrl
        : profile.bannerImageUrl || ''
    ).slice(0, VALIDATION_BOUNDS.bannerImageMaxLength);
    const cleanAvatarUrl = (
      nextProfile.avatarImageUrl !== undefined
        ? nextProfile.avatarImageUrl
        : profile.avatarImageUrl || ''
    ).slice(0, VALIDATION_BOUNDS.avatarImageMaxLength);
    const cleanScrollingTruckUrl = (
      nextProfile.scrollingTruckImageUrl !== undefined
        ? nextProfile.scrollingTruckImageUrl
        : profile.scrollingTruckImageUrl || ''
    ).slice(0, VALIDATION_BOUNDS.scrollingTruckImageMaxLength);

    if (!user) {
      setBannerImgFailed(false);
      setAvatarImgFailed(false);
      setScrollingTruckImgFailed(false);
      setProfile({
        ...nextProfile,
        fleetTitle: cleanFleetTitle,
        bannerImageUrl: cleanBannerUrl,
        avatarImageUrl: cleanAvatarUrl,
        scrollingTruckImageUrl: cleanScrollingTruckUrl,
      });
      return;
    }

    const profilePath = `users/${user.uid}/profile/info`;
    const ref = doc(db, 'users', user.uid, 'profile', 'info');
    const safeDriverName = (
      nextProfile.driverName.trim() ||
      user.displayName ||
      'New Driver'
    ).slice(0, VALIDATION_BOUNDS.driverNameMaxLength);
    try {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        await updateDoc(ref, {
          driverName: safeDriverName,
          truckPlate: nextProfile.truckPlate.trim().slice(0, VALIDATION_BOUNDS.truckPlateMaxLength),
          transportCompany: nextProfile.transportCompany
            .trim()
            .slice(0, VALIDATION_BOUNDS.transportCompanyMaxLength),
          phone: nextProfile.phone.trim().slice(0, VALIDATION_BOUNDS.phoneMaxLength),
          fleetTitle: cleanFleetTitle,
          bannerImageUrl: cleanBannerUrl,
          avatarImageUrl: cleanAvatarUrl,
          scrollingTruckImageUrl: cleanScrollingTruckUrl,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          uid: user.uid,
          driverName: safeDriverName,
          truckPlate: nextProfile.truckPlate.trim().slice(0, VALIDATION_BOUNDS.truckPlateMaxLength),
          transportCompany: nextProfile.transportCompany
            .trim()
            .slice(0, VALIDATION_BOUNDS.transportCompanyMaxLength),
          phone: nextProfile.phone.trim().slice(0, VALIDATION_BOUNDS.phoneMaxLength),
          fleetTitle: cleanFleetTitle,
          bannerImageUrl: cleanBannerUrl,
          avatarImageUrl: cleanAvatarUrl,
          scrollingTruckImageUrl: cleanScrollingTruckUrl,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setBannerImgFailed(false);
      setAvatarImgFailed(false);
      setScrollingTruckImgFailed(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, profilePath);
    }
  };

  const handleQuickSaveFleetTitle = async () => {
    await handleSaveProfile({ ...profile, fleetTitle: fleetTitleDraft });
    setEditingFleetTitle(false);
  };

  const handleQuickDeleteFleetTitle = async () => {
    await handleSaveProfile({ ...profile, fleetTitle: '' });
    setEditingFleetTitle(false);
  };

  const handleSaveTrip = async (values: TripFormValues, existing: TripRecord | null) => {
    const remainingAmount = Math.max(0, Number((values.tripAmount - values.amountReceived).toFixed(2)));
    const hasScan = Boolean(values.scanDataUrl);

    const shouldSyncDiesel = values.autoSyncDiesel ?? dieselAutoSettings.enabled;
    const defaultDieselAmt =
      values.tripScope === 'international'
        ? dieselAutoSettings.internationalDefaultAmount
        : dieselAutoSettings.localDefaultAmount;
    const defaultDieselLit =
      values.tripScope === 'international'
        ? dieselAutoSettings.internationalDefaultLiters
        : dieselAutoSettings.localDefaultLiters;
    const targetDieselAmt = Math.min(
      VALIDATION_BOUNDS.maxCurrencyAmount,
      Math.max(0, Number(values.dieselAmount ?? defaultDieselAmt) || 0)
    );
    const targetDieselLit = Math.min(
      VALIDATION_BOUNDS.maxLiters,
      Math.max(0, Number(values.dieselLiters ?? defaultDieselLit) || 0)
    );
    const explicitDieselRecAmt =
      values.dieselReceivedAmount !== undefined
        ? Math.min(
            VALIDATION_BOUNDS.maxCurrencyAmount,
            Math.max(0, Number(values.dieselReceivedAmount) || 0)
          )
        : undefined;
    const explicitDieselRecLit =
      values.dieselReceivedLiters !== undefined
        ? Math.min(
            VALIDATION_BOUNDS.maxLiters,
            Math.max(0, Number(values.dieselReceivedLiters) || 0)
          )
        : undefined;
    const targetDieselMethod: DieselPaymentMethod =
      values.dieselPaymentMethod || dieselAutoSettings.defaultMethod;
    const autoStationLabel =
      (values.dieselStation?.trim() || `${values.tripFrom} → ${values.tripTo}`)
        .trim()
        .slice(0, VALIDATION_BOUNDS.stationMaxLength) || 'Trip Diesel';

    const resolveDieselValues = (existingRecAmt = 0, existingRecLit = 0) => {
      const rawRecAmt = explicitDieselRecAmt !== undefined ? explicitDieselRecAmt : existingRecAmt;
      const rawRecLit = explicitDieselRecLit !== undefined ? explicitDieselRecLit : existingRecLit;
      const nextStatus: DieselStatus =
        values.dieselStatus === 'settled' ||
        (values.dieselStatus !== 'pending' && targetDieselAmt > 0 && rawRecAmt >= targetDieselAmt)
          ? 'settled'
          : 'pending';
      const finalRecAmt =
        nextStatus === 'settled' && targetDieselAmt > 0 && rawRecAmt < targetDieselAmt
          ? targetDieselAmt
          : rawRecAmt;
      const finalRecLit =
        nextStatus === 'settled' && targetDieselLit > 0 && rawRecLit < targetDieselLit
          ? targetDieselLit
          : rawRecLit;
      const remAmt =
        nextStatus === 'settled'
          ? 0
          : Math.max(0, Number((targetDieselAmt - finalRecAmt).toFixed(2)));
      const remLit =
        nextStatus === 'settled'
          ? 0
          : Math.max(0, Number((targetDieselLit - finalRecLit).toFixed(2)));
      return {
        nextStatus,
        finalRecAmt: Number(finalRecAmt.toFixed(2)),
        finalRecLit: Number(finalRecLit.toFixed(2)),
        remAmt,
        remLit,
      };
    };

    const hasAnyDieselData =
      targetDieselAmt > 0 ||
      targetDieselLit > 0 ||
      (explicitDieselRecAmt ?? 0) > 0 ||
      (explicitDieselRecLit ?? 0) > 0;

    if (!user) {
      const id = existing ? existing.id : `trip_${Date.now()}`;
      const record: TripRecord = {
        id,
        ownerId: 'guest',
        date: values.date,
        offLoadingDate: values.offLoadingDate,
        deliveryNo: values.deliveryNo,
        tripFrom: values.tripFrom,
        tripTo: values.tripTo,
        tripScope: values.tripScope,
        tripAmount: values.tripAmount,
        amountReceived: values.amountReceived,
        remainingAmount,
        mokhalphaDetails: values.mokhalphaDetails,
        mokhalphaAmount: values.mokhalphaAmount,
        paymentStatus: values.paymentStatus,
        deliveryNoteHandedOver: values.deliveryNoteHandedOver,
        handoverDate: values.handoverDate,
        notes: values.notes,
        hasScan,
        localScanDataUrl: values.scanDataUrl || undefined,
      };
      const updated = existing
        ? localTrips.map((t) => (t.id === existing.id ? record : t))
        : [record, ...localTrips];
      setLocalTrips(updated);

      if (shouldSyncDiesel && hasAnyDieselData) {
        const autoDieselId = sanitizeId(`auto_${id}`);
        setLocalDieselLogs((prev) => {
          const existingDiesel = prev.find(
            (d) => d.id === autoDieselId || d.linkedTripId === id
          );
          if (
            existingDiesel &&
            existingDiesel.status === 'settled' &&
            values.dieselStatus !== 'pending' &&
            !isAdmin
          ) {
            return prev;
          }
          const resolved = resolveDieselValues(
            existingDiesel?.receivedAmount ?? 0,
            existingDiesel?.receivedLiters ?? 0
          );
          const nextRecord: DieselRecord = {
            id: existingDiesel?.id || autoDieselId,
            ownerId: 'guest',
            date: values.date,
            stationOrRoute: autoStationLabel,
            deliveryNo: values.deliveryNo.slice(0, VALIDATION_BOUNDS.deliveryNoMaxLength),
            paymentMethod: targetDieselMethod,
            totalAmount: Number(targetDieselAmt.toFixed(2)),
            receivedAmount: resolved.finalRecAmt,
            remainingAmount: resolved.remAmt,
            totalLiters: Number(targetDieselLit.toFixed(2)),
            receivedLiters: resolved.finalRecLit,
            remainingLiters: resolved.remLit,
            odometerKm: existingDiesel?.odometerKm ?? 0,
            status: resolved.nextStatus,
            notes:
              existingDiesel?.notes ||
              `Auto-synced from ${values.tripScope === 'international' ? 'International' : 'Local'} trip`,
            entrySource: existingDiesel?.entrySource || 'auto',
            linkedTripId: id,
          };
          return existingDiesel
            ? prev.map((d) => (d.id === existingDiesel.id ? nextRecord : d))
            : [nextRecord, ...prev];
        });
      }
      return;
    }

    const tripId = existing ? existing.id : sanitizeId(`trip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
    const tripPath = `users/${user.uid}/trips/${tripId}`;
    const scanPath = `users/${user.uid}/tripScans/${tripId}`;
    const tripRef = doc(db, 'users', user.uid, 'trips', tripId);
    const scanRef = doc(db, 'users', user.uid, 'tripScans', tripId);

    try {
      const batch = writeBatch(db);

      if (!existing) {
        batch.set(tripRef, {
          id: tripId,
          ownerId: user.uid,
          date: values.date,
          offLoadingDate: values.offLoadingDate,
          deliveryNo: values.deliveryNo,
          tripFrom: values.tripFrom,
          tripTo: values.tripTo,
          tripScope: values.tripScope,
          tripAmount: values.tripAmount,
          amountReceived: values.amountReceived,
          remainingAmount,
          mokhalphaDetails: values.mokhalphaDetails,
          mokhalphaAmount: values.mokhalphaAmount,
          paymentStatus: values.paymentStatus,
          deliveryNoteHandedOver: values.deliveryNoteHandedOver,
          handoverDate: values.handoverDate,
          notes: values.notes,
          hasScan,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (values.scanDataUrl) {
          const mimeType = getAttachmentMimeType(values.scanDataUrl);
          batch.set(scanRef, {
            tripId,
            ownerId: user.uid,
            imageDataUrl: values.scanDataUrl,
            mimeType,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          scanCacheRef.current[tripId] = values.scanDataUrl;
          setScanPreviewMap((prev) => ({ ...prev, [tripId]: values.scanDataUrl! }));
        }
      } else {
        batch.update(tripRef, {
          date: values.date,
          offLoadingDate: values.offLoadingDate,
          deliveryNo: values.deliveryNo,
          tripFrom: values.tripFrom,
          tripTo: values.tripTo,
          tripScope: values.tripScope,
          tripAmount: values.tripAmount,
          amountReceived: values.amountReceived,
          remainingAmount,
          mokhalphaDetails: values.mokhalphaDetails,
          mokhalphaAmount: values.mokhalphaAmount,
          paymentStatus: values.paymentStatus,
          deliveryNoteHandedOver: values.deliveryNoteHandedOver,
          handoverDate: values.handoverDate,
          notes: values.notes,
          hasScan,
          updatedAt: serverTimestamp(),
        });

        if (values.scanDataUrl) {
          const mimeType = getAttachmentMimeType(values.scanDataUrl);
          const existingScanSnap = await getDoc(scanRef);
          if (existingScanSnap.exists()) {
            batch.update(scanRef, {
              imageDataUrl: values.scanDataUrl,
              mimeType,
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.set(scanRef, {
              tripId,
              ownerId: user.uid,
              imageDataUrl: values.scanDataUrl,
              mimeType,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          scanCacheRef.current[tripId] = values.scanDataUrl;
          setScanPreviewMap((prev) => ({ ...prev, [tripId]: values.scanDataUrl! }));
        } else if (existing.hasScan && !values.scanDataUrl) {
          batch.delete(scanRef);
          delete scanCacheRef.current[tripId];
          setScanPreviewMap((prev) => {
            const next = { ...prev };
            delete next[tripId];
            return next;
          });
        }
      }

      if (shouldSyncDiesel && hasAnyDieselData) {
        const defaultAutoId = sanitizeId(`auto_${tripId}`);
        const existingMatched = cloudDieselLogs.find(
          (d) => d.id === defaultAutoId || d.linkedTripId === tripId
        );
        const targetDieselId = existingMatched ? existingMatched.id : defaultAutoId;
        const dieselRef = doc(db, 'users', user.uid, 'dieselLogs', targetDieselId);
        const dieselSnap = await getDoc(dieselRef);

        if (dieselSnap.exists()) {
          const dData = dieselSnap.data();
          const resolved = resolveDieselValues(
            Math.max(0, Number(dData.receivedAmount ?? 0)),
            Math.max(0, Number(dData.receivedLiters ?? 0))
          );

          batch.update(dieselRef, {
            date: values.date,
            stationOrRoute: autoStationLabel,
            deliveryNo: values.deliveryNo.slice(0, VALIDATION_BOUNDS.deliveryNoMaxLength),
            paymentMethod: targetDieselMethod,
            totalAmount: Number(targetDieselAmt.toFixed(2)),
            receivedAmount: resolved.finalRecAmt,
            remainingAmount: resolved.remAmt,
            totalLiters: Number(targetDieselLit.toFixed(2)),
            receivedLiters: resolved.finalRecLit,
            remainingLiters: resolved.remLit,
            status: resolved.nextStatus,
            entrySource: existingMatched?.entrySource || 'auto',
            linkedTripId: tripId,
            updatedAt: serverTimestamp(),
          });
        } else {
          const resolved = resolveDieselValues(0, 0);
          batch.set(dieselRef, {
            id: targetDieselId,
            ownerId: user.uid,
            date: values.date,
            stationOrRoute: autoStationLabel,
            deliveryNo: values.deliveryNo.slice(0, VALIDATION_BOUNDS.deliveryNoMaxLength),
            paymentMethod: targetDieselMethod,
            totalAmount: Number(targetDieselAmt.toFixed(2)),
            receivedAmount: resolved.finalRecAmt,
            remainingAmount: resolved.remAmt,
            totalLiters: Number(targetDieselLit.toFixed(2)),
            receivedLiters: resolved.finalRecLit,
            remainingLiters: resolved.remLit,
            odometerKm: 0,
            status: resolved.nextStatus,
            notes: `Auto-synced from ${values.tripScope === 'international' ? 'International' : 'Local'} trip`,
            entrySource: 'auto',
            linkedTripId: tripId,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, tripPath || scanPath);
    }
  };

  const handleRecordPayment = async (
    trip: TripRecord,
    newAmountReceived: number,
    markPaid: boolean
  ) => {
    const clampedReceived = Math.max(0, newAmountReceived);
    const remainingAmount = markPaid
      ? 0
      : Math.max(0, Number((trip.tripAmount - clampedReceived).toFixed(2)));
    const nextStatus = markPaid ? 'paid' : 'unpaid';

    if (!user) {
      const updated = localTrips.map((item) =>
        item.id === trip.id
          ? {
              ...item,
              amountReceived: clampedReceived,
              remainingAmount,
              paymentStatus: nextStatus as 'paid' | 'unpaid',
            }
          : item
      );
      setLocalTrips(updated);
      setSelectedTrip((prev) =>
        prev && prev.id === trip.id
          ? {
              ...prev,
              amountReceived: clampedReceived,
              remainingAmount,
              paymentStatus: nextStatus,
            }
          : prev
      );
      return;
    }

    const tripPath = `users/${user.uid}/trips/${trip.id}`;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'trips', trip.id), {
        amountReceived: clampedReceived,
        remainingAmount,
        paymentStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, tripPath);
    }
  };

  const handleReopenPaidTrip = async (trip: TripRecord) => {
    await handleRecordPayment(trip, trip.amountReceived, false);
    setEditingTrip((prev) => (prev && prev.id === trip.id ? { ...prev, paymentStatus: 'unpaid' } : prev));
  };

  const handleBulkHandover = async (
    tripIds: string[],
    handedOver: boolean,
    customHandoverDate?: string
  ) => {
    if (tripIds.length === 0) return;
    const cleanDate = handedOver
      ? customHandoverDate && VALIDATION_BOUNDS.datePattern.test(customHandoverDate)
        ? customHandoverDate
        : getTodayDateString()
      : '';

    if (!user) {
      const idSet = new Set(tripIds);
      setLocalTrips((prev) =>
        prev.map((item) =>
          idSet.has(item.id)
            ? { ...item, deliveryNoteHandedOver: handedOver, handoverDate: cleanDate }
            : item
        )
      );
      setSelectedTrip((prev) =>
        prev && idSet.has(prev.id)
          ? { ...prev, deliveryNoteHandedOver: handedOver, handoverDate: cleanDate }
          : prev
      );
      setSyncMessage(t.handoverSavedNotice);
      setTimeout(() => setSyncMessage(''), 3000);
      return;
    }

    const CHUNK_SIZE = 400;
    try {
      for (let i = 0; i < tripIds.length; i += CHUNK_SIZE) {
        const chunk = tripIds.slice(i, i + CHUNK_SIZE);
        const batch = writeBatch(db);
        chunk.forEach((id) => {
          batch.update(doc(db, 'users', user.uid, 'trips', id), {
            deliveryNoteHandedOver: handedOver,
            handoverDate: cleanDate,
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
      }
      setSyncMessage(t.handoverSavedNotice);
      setTimeout(() => setSyncMessage(''), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/trips`);
    }
  };

  const handleToggleHandover = async (trip: TripRecord, handedOver: boolean) => {
    setHandoverToggleBusyId(trip.id);
    try {
      await handleBulkHandover([trip.id], handedOver, getTodayDateString());
    } finally {
      setHandoverToggleBusyId(null);
    }
  };

  const handleDeleteTrip = async (tripId: string) => {
    setSelectedTripIds((prev) => {
      if (!prev.has(tripId)) return prev;
      const next = new Set(prev);
      next.delete(tripId);
      return next;
    });

    const autoDieselId = sanitizeId(`auto_${tripId}`);

    if (!user) {
      const updated = localTrips.filter((t) => t.id !== tripId);
      setLocalTrips(updated);
      setLocalDieselLogs((prev) =>
        prev.filter(
          (d) =>
            !(
              (d.id === autoDieselId || d.linkedTripId === tripId) &&
              d.receivedAmount === 0 &&
              d.status === 'pending'
            )
        )
      );
      return;
    }

    const tripPath = `users/${user.uid}/trips/${tripId}`;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', user.uid, 'trips', tripId));
      batch.delete(doc(db, 'users', user.uid, 'tripScans', tripId));
      const linkedAuto = cloudDieselLogs.find(
        (d) =>
          (d.id === autoDieselId || d.linkedTripId === tripId) &&
          d.receivedAmount === 0 &&
          d.status === 'pending'
      );
      if (linkedAuto) {
        batch.delete(doc(db, 'users', user.uid, 'dieselLogs', linkedAuto.id));
      }
      await batch.commit();
      delete scanCacheRef.current[tripId];
      setScanPreviewMap((prev) => {
        const next = { ...prev };
        delete next[tripId];
        return next;
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, tripPath);
    }
  };

  const handleOpenCreateDiesel = () => {
    setPrefillDieselTrip(null);
    setEditingDiesel(null);
    setDieselModalOpen(true);
  };

  const handleOpenEditDiesel = (entry: DieselRecord) => {
    setPrefillDieselTrip(null);
    setEditingDiesel(entry);
    setDieselModalOpen(true);
  };

  const handleSaveDiesel = async (values: DieselFormValues, existing: DieselRecord | null) => {
    const cleanDate = VALIDATION_BOUNDS.datePattern.test(values.date)
      ? values.date
      : getTodayDateString();
    const cleanStation =
      values.stationOrRoute.trim().slice(0, VALIDATION_BOUNDS.stationMaxLength) || 'Fuel Station';
    const cleanDelivery = values.deliveryNo.trim().slice(0, VALIDATION_BOUNDS.deliveryNoMaxLength);
    const cleanNotes = values.notes.trim().slice(0, VALIDATION_BOUNDS.notesMaxLength);

    const totalAmount = Math.min(
      VALIDATION_BOUNDS.maxCurrencyAmount,
      Math.max(0, Number(values.totalAmount) || 0)
    );
    const receivedAmount = Math.min(
      VALIDATION_BOUNDS.maxCurrencyAmount,
      Math.max(0, Number(values.receivedAmount) || 0)
    );
    const remainingAmount =
      values.status === 'settled'
        ? 0
        : Math.max(0, Number((totalAmount - receivedAmount).toFixed(2)));

    const totalLiters = Math.min(
      VALIDATION_BOUNDS.maxLiters,
      Math.max(0, Number(values.totalLiters) || 0)
    );
    const receivedLiters = Math.min(
      VALIDATION_BOUNDS.maxLiters,
      Math.max(0, Number(values.receivedLiters) || 0)
    );
    const remainingLiters =
      values.status === 'settled'
        ? 0
        : Math.max(0, Number((totalLiters - receivedLiters).toFixed(2)));

    const odometerKm = Math.min(
      VALIDATION_BOUNDS.maxOdometerKm,
      Math.max(0, Math.round(Number(values.odometerKm) || 0))
    );

    const entrySource =
      values.entrySource ||
      existing?.entrySource ||
      (existing?.id.startsWith('auto_') ? 'auto' : 'manual');
    const linkedTripId = (values.linkedTripId ?? existing?.linkedTripId ?? '').slice(
      0,
      VALIDATION_BOUNDS.idMaxLength
    );

    if (!user) {
      const id = existing ? existing.id : `diesel_${Date.now()}`;
      const record: DieselRecord = {
        id,
        ownerId: 'guest',
        date: cleanDate,
        stationOrRoute: cleanStation,
        deliveryNo: cleanDelivery,
        paymentMethod: values.paymentMethod,
        totalAmount: Number(totalAmount.toFixed(2)),
        receivedAmount: Number(receivedAmount.toFixed(2)),
        remainingAmount,
        totalLiters: Number(totalLiters.toFixed(2)),
        receivedLiters: Number(receivedLiters.toFixed(2)),
        remainingLiters,
        odometerKm,
        status: values.status,
        notes: cleanNotes,
        entrySource,
        linkedTripId,
      };
      setLocalDieselLogs((prev) =>
        existing ? prev.map((item) => (item.id === existing.id ? record : item)) : [record, ...prev]
      );
      setSyncMessage(t.dieselSavedNotice);
      setTimeout(() => setSyncMessage(''), 3000);
      return;
    }

    const dieselId = existing
      ? existing.id
      : sanitizeId(`diesel_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
    const dieselPath = `users/${user.uid}/dieselLogs/${dieselId}`;
    const dieselRef = doc(db, 'users', user.uid, 'dieselLogs', dieselId);

    try {
      if (!existing) {
        await setDoc(dieselRef, {
          id: dieselId,
          ownerId: user.uid,
          date: cleanDate,
          stationOrRoute: cleanStation,
          deliveryNo: cleanDelivery,
          paymentMethod: values.paymentMethod,
          totalAmount: Number(totalAmount.toFixed(2)),
          receivedAmount: Number(receivedAmount.toFixed(2)),
          remainingAmount,
          totalLiters: Number(totalLiters.toFixed(2)),
          receivedLiters: Number(receivedLiters.toFixed(2)),
          remainingLiters,
          odometerKm,
          status: values.status,
          notes: cleanNotes,
          entrySource,
          linkedTripId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(dieselRef, {
          date: cleanDate,
          stationOrRoute: cleanStation,
          deliveryNo: cleanDelivery,
          paymentMethod: values.paymentMethod,
          totalAmount: Number(totalAmount.toFixed(2)),
          receivedAmount: Number(receivedAmount.toFixed(2)),
          remainingAmount,
          totalLiters: Number(totalLiters.toFixed(2)),
          receivedLiters: Number(receivedLiters.toFixed(2)),
          remainingLiters,
          odometerKm,
          status: values.status,
          notes: cleanNotes,
          entrySource,
          linkedTripId,
          updatedAt: serverTimestamp(),
        });
      }
      setSyncMessage(t.dieselSavedNotice);
      setTimeout(() => setSyncMessage(''), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, dieselPath);
    }
  };

  const handleMarkFullDieselReceived = async (entry: DieselRecord) => {
    if (!user) {
      setLocalDieselLogs((prev) =>
        prev.map((item) =>
          item.id === entry.id
            ? {
                ...item,
                receivedAmount: item.totalAmount,
                remainingAmount: 0,
                receivedLiters: item.totalLiters,
                remainingLiters: 0,
                status: 'settled',
              }
            : item
        )
      );
      setSyncMessage(t.dieselSavedNotice);
      setTimeout(() => setSyncMessage(''), 3000);
      return;
    }

    const dieselPath = `users/${user.uid}/dieselLogs/${entry.id}`;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'dieselLogs', entry.id), {
        receivedAmount: entry.totalAmount,
        remainingAmount: 0,
        receivedLiters: entry.totalLiters,
        remainingLiters: 0,
        status: 'settled',
        updatedAt: serverTimestamp(),
      });
      setSyncMessage(t.dieselSavedNotice);
      setTimeout(() => setSyncMessage(''), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, dieselPath);
    }
  };

  const handleReopenDiesel = async (entry: DieselRecord) => {
    if (!user) {
      setLocalDieselLogs((prev) =>
        prev.map((item) => (item.id === entry.id ? { ...item, status: 'pending' } : item))
      );
      setEditingDiesel((prev) => (prev && prev.id === entry.id ? { ...prev, status: 'pending' } : prev));
      return;
    }

    const dieselPath = `users/${user.uid}/dieselLogs/${entry.id}`;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'dieselLogs', entry.id), {
        status: 'pending',
        updatedAt: serverTimestamp(),
      });
      setEditingDiesel((prev) => (prev && prev.id === entry.id ? { ...prev, status: 'pending' } : prev));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, dieselPath);
    }
  };

  const handleDeleteDiesel = async (dieselId: string) => {
    if (!user) {
      setLocalDieselLogs((prev) => prev.filter((item) => item.id !== dieselId));
      setSyncMessage(t.dieselDeletedNotice);
      setTimeout(() => setSyncMessage(''), 3000);
      return;
    }

    const dieselPath = `users/${user.uid}/dieselLogs/${dieselId}`;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'dieselLogs', dieselId));
      setSyncMessage(t.dieselDeletedNotice);
      setTimeout(() => setSyncMessage(''), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, dieselPath);
    }
  };

  const handleQuickReceiveDiesel = async (
    entry: DieselRecord,
    addAmount: number,
    addLiters: number
  ) => {
    const cleanAddAmt = Math.max(0, Number(addAmount) || 0);
    const cleanAddLit = Math.max(0, Number(addLiters) || 0);
    if (cleanAddAmt === 0 && cleanAddLit === 0) return;

    const nextReceivedAmount = Math.min(
      VALIDATION_BOUNDS.maxCurrencyAmount,
      Number((entry.receivedAmount + cleanAddAmt).toFixed(2))
    );
    const nextReceivedLiters = Math.min(
      VALIDATION_BOUNDS.maxLiters,
      Number((entry.receivedLiters + cleanAddLit).toFixed(2))
    );
    const settledByAmt = entry.totalAmount > 0 && nextReceivedAmount >= entry.totalAmount;
    const settledByLit =
      entry.totalAmount === 0 && entry.totalLiters > 0 && nextReceivedLiters >= entry.totalLiters;
    const nextStatus = settledByAmt || settledByLit ? 'settled' : 'pending';
    const nextRemainingAmount =
      nextStatus === 'settled'
        ? 0
        : Math.max(0, Number((entry.totalAmount - nextReceivedAmount).toFixed(2)));
    const nextRemainingLiters =
      nextStatus === 'settled'
        ? 0
        : Math.max(0, Number((entry.totalLiters - nextReceivedLiters).toFixed(2)));

    if (!user) {
      setLocalDieselLogs((prev) =>
        prev.map((item) =>
          item.id === entry.id
            ? {
                ...item,
                receivedAmount: nextReceivedAmount,
                remainingAmount: nextRemainingAmount,
                receivedLiters: nextReceivedLiters,
                remainingLiters: nextRemainingLiters,
                status: nextStatus,
              }
            : item
        )
      );
      setSyncMessage(t.dieselSavedNotice);
      setTimeout(() => setSyncMessage(''), 3000);
      return;
    }

    const dieselPath = `users/${user.uid}/dieselLogs/${entry.id}`;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'dieselLogs', entry.id), {
        receivedAmount: nextReceivedAmount,
        remainingAmount: nextRemainingAmount,
        receivedLiters: nextReceivedLiters,
        remainingLiters: nextRemainingLiters,
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setSyncMessage(t.dieselSavedNotice);
      setTimeout(() => setSyncMessage(''), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, dieselPath);
    }
  };

  const handleSyncTripsToDiesel = async (): Promise<number> => {
    const existingList = dieselLogs;
    const missingTrips = trips.filter((trip) => {
      const expectedAutoId = sanitizeId(`auto_${trip.id}`);
      return !existingList.some(
        (d) =>
          d.id === expectedAutoId ||
          d.linkedTripId === trip.id ||
          (trip.deliveryNo &&
            d.deliveryNo.trim().toLowerCase() === trip.deliveryNo.trim().toLowerCase())
      );
    });

    if (missingTrips.length === 0) return 0;

    const toCreate: DieselRecord[] = missingTrips.map((trip) => {
      const isIntl = trip.tripScope === 'international';
      const totalAmt = Math.min(
        VALIDATION_BOUNDS.maxCurrencyAmount,
        Math.max(
          0,
          Number(
            isIntl
              ? dieselAutoSettings.internationalDefaultAmount
              : dieselAutoSettings.localDefaultAmount
          ) || 0
        )
      );
      const totalLit = Math.min(
        VALIDATION_BOUNDS.maxLiters,
        Math.max(
          0,
          Number(
            isIntl
              ? dieselAutoSettings.internationalDefaultLiters
              : dieselAutoSettings.localDefaultLiters
          ) || 0
        )
      );
      return {
        id: sanitizeId(`auto_${trip.id}`),
        ownerId: user?.uid || 'guest',
        date: VALIDATION_BOUNDS.datePattern.test(trip.date)
          ? trip.date
          : getTodayDateString(),
        stationOrRoute:
          `${trip.tripFrom} → ${trip.tripTo}`.trim().slice(0, VALIDATION_BOUNDS.stationMaxLength) ||
          'Trip Diesel',
        deliveryNo: trip.deliveryNo.slice(0, VALIDATION_BOUNDS.deliveryNoMaxLength),
        paymentMethod: dieselAutoSettings.defaultMethod,
        totalAmount: Number(totalAmt.toFixed(2)),
        receivedAmount: 0,
        remainingAmount: Number(totalAmt.toFixed(2)),
        totalLiters: Number(totalLit.toFixed(2)),
        receivedLiters: 0,
        remainingLiters: Number(totalLit.toFixed(2)),
        odometerKm: 0,
        status: 'pending',
        notes: `Auto-synced from ${isIntl ? 'International' : 'Local'} trip`,
        entrySource: 'auto',
        linkedTripId: trip.id,
      };
    });

    if (!user) {
      setLocalDieselLogs((prev) => [...toCreate, ...prev]);
      return toCreate.length;
    }

    const CHUNK_SIZE = 400;
    try {
      for (let i = 0; i < toCreate.length; i += CHUNK_SIZE) {
        const chunk = toCreate.slice(i, i + CHUNK_SIZE);
        const batch = writeBatch(db);
        chunk.forEach((rec) => {
          batch.set(doc(db, 'users', user.uid, 'dieselLogs', rec.id), {
            ...rec,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
      }
      return toCreate.length;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/dieselLogs`);
      return 0;
    }
  };

  const handleSaveSiteConfigPartial = async (updates: Partial<SiteConfig>) => {
    if (!user || !isAdmin) return;
    const normalized = normalizeSiteConfig({
      ...siteConfig,
      ...updates,
      updatedBy: user.uid,
    });
    const ref = doc(db, 'siteConfig', 'global');
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          ...normalized,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...normalized,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setSyncMessage('Site settings updated live.');
      setTimeout(() => setSyncMessage(''), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'siteConfig/global');
    }
  };

  const handleSaveInfoPageInline = async (
    page: InfoPageKind,
    draft: Partial<SitePageContent>,
    contactUpdates?: { supportEmail: string; footerDomainLabel: string }
  ) => {
    if (!user || !isAdmin) return;
    const payload = sanitizeSitePagePayload(page, draft, user.uid);
    const pageRef = doc(db, 'sitePages', page);
    try {
      const snap = await getDoc(pageRef);
      if (snap.exists()) {
        await updateDoc(pageRef, {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(pageRef, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const currentHidden = new Set(siteConfig.hiddenFooterPages);
      if (payload.isHidden) {
        currentHidden.add(page);
      } else {
        currentHidden.delete(page);
      }
      await handleSaveSiteConfigPartial({
        hiddenFooterPages: Array.from(currentHidden),
        ...(contactUpdates
          ? {
              supportEmail: contactUpdates.supportEmail,
              footerDomainLabel: contactUpdates.footerDomainLabel,
            }
          : {}),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `sitePages/${page}`);
    }
  };

  const handleResetInfoPageInline = async (page: InfoPageKind) => {
    if (!user || !isAdmin) return;
    const pageRef = doc(db, 'sitePages', page);
    try {
      await deleteDoc(pageRef);
      if (siteConfig.hiddenFooterPages.includes(page)) {
        await handleSaveSiteConfigPartial({
          hiddenFooterPages: siteConfig.hiddenFooterPages.filter((p) => p !== page),
        });
      }
      setSyncMessage(`Reset ${page} page to default.`);
      setTimeout(() => setSyncMessage(''), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `sitePages/${page}`);
    }
  };

  const handleToggleQuickSiteEditor = () => {
    if (!siteQuickEditOpen) {
      setSiteQuickBrand(siteConfig.appBrand);
      setSiteQuickSubtitle(siteConfig.appSubtitle);
      setSiteQuickSupportEmail(siteConfig.supportEmail);
      setSiteQuickAnnouncementEnabled(siteConfig.announcementEnabled);
      setSiteQuickAnnouncementText(siteConfig.announcementText);
      setSiteQuickCopyrightPrefix(siteConfig.footerCopyrightPrefix);
      setSiteQuickDomainLabel(siteConfig.footerDomainLabel);
    }
    setSiteQuickEditOpen((prev) => !prev);
  };

  const handleSaveQuickSiteEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSiteQuickSaving(true);
    try {
      await handleSaveSiteConfigPartial({
        appBrand: siteQuickBrand,
        appSubtitle: siteQuickSubtitle,
        supportEmail: siteQuickSupportEmail,
        announcementEnabled: siteQuickAnnouncementEnabled,
        announcementText: siteQuickAnnouncementText,
        footerCopyrightPrefix: siteQuickCopyrightPrefix,
        footerDomainLabel: siteQuickDomainLabel,
      });
      setSiteQuickEditOpen(false);
    } finally {
      setSiteQuickSaving(false);
    }
  };

  const scopeCounts = useMemo(() => {
    const base =
      activeView === 'mokhalpha'
        ? trips.filter((item) => item.mokhalphaAmount > 0 || item.mokhalphaDetails.trim())
        : trips;
    let local = 0;
    let international = 0;
    base.forEach((item) => {
      if (item.tripScope === 'international') international += 1;
      else local += 1;
    });
    return { all: base.length, local, international };
  }, [trips, activeView]);

  const tripDieselSummaryMap = useMemo(() => {
    const map = new Map<
      string,
      {
        primary: DieselRecord | null;
        count: number;
        totalAmount: number;
        receivedAmount: number;
        remainingAmount: number;
        totalLiters: number;
        receivedLiters: number;
        remainingLiters: number;
        status: 'none' | 'pending' | 'settled';
      }
    >();

    trips.forEach((trip) => {
      const expectedAutoId = sanitizeId(`auto_${trip.id}`);
      const cleanDeliv = trip.deliveryNo.trim().toLowerCase();
      const linked = dieselLogs.filter(
        (d) =>
          d.id === expectedAutoId ||
          d.linkedTripId === trip.id ||
          (cleanDeliv !== '' && d.deliveryNo.trim().toLowerCase() === cleanDeliv)
      );

      if (linked.length === 0) {
        map.set(trip.id, {
          primary: null,
          count: 0,
          totalAmount: 0,
          receivedAmount: 0,
          remainingAmount: 0,
          totalLiters: 0,
          receivedLiters: 0,
          remainingLiters: 0,
          status: 'none',
        });
        return;
      }

      const primary =
        linked.find((d) => d.id === expectedAutoId || d.linkedTripId === trip.id) ?? linked[0];
      const totalAmount = Number(linked.reduce((acc, d) => acc + d.totalAmount, 0).toFixed(2));
      const receivedAmount = Number(linked.reduce((acc, d) => acc + d.receivedAmount, 0).toFixed(2));
      const remainingAmount = Number(linked.reduce((acc, d) => acc + d.remainingAmount, 0).toFixed(2));
      const totalLiters = Number(linked.reduce((acc, d) => acc + d.totalLiters, 0).toFixed(2));
      const receivedLiters = Number(linked.reduce((acc, d) => acc + d.receivedLiters, 0).toFixed(2));
      const remainingLiters = Number(linked.reduce((acc, d) => acc + d.remainingLiters, 0).toFixed(2));
      const anyPending = linked.some((d) => d.status === 'pending');

      map.set(trip.id, {
        primary,
        count: linked.length,
        totalAmount,
        receivedAmount,
        remainingAmount,
        totalLiters,
        receivedLiters,
        remainingLiters,
        status: anyPending ? 'pending' : 'settled',
      });
    });

    return map;
  }, [trips, dieselLogs]);

  const visibleTrips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return trips.filter((t) => {
      if (activeView === 'mokhalpha' && t.mokhalphaAmount <= 0 && !t.mokhalphaDetails.trim()) {
        return false;
      }
      if (statusFilter === 'paid' || statusFilter === 'unpaid') {
        if (t.paymentStatus !== statusFilter) return false;
      } else if (statusFilter === 'diesel_pending') {
        if (tripDieselSummaryMap.get(t.id)?.status !== 'pending') return false;
      } else if (statusFilter === 'diesel_settled') {
        if (tripDieselSummaryMap.get(t.id)?.status !== 'settled') return false;
      }
      const itemScope: TripScope = t.tripScope === 'international' ? 'international' : 'local';
      if (scopeFilter !== 'all' && itemScope !== scopeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        t.deliveryNo.toLowerCase().includes(q) ||
        t.tripFrom.toLowerCase().includes(q) ||
        t.tripTo.toLowerCase().includes(q) ||
        itemScope.includes(q) ||
        t.mokhalphaDetails.toLowerCase().includes(q) ||
        t.date.includes(q) ||
        (t.offLoadingDate || '').includes(q)
      );
    });
  }, [trips, activeView, statusFilter, scopeFilter, searchQuery, tripDieselSummaryMap]);

  const visibleTripIds = useMemo(() => visibleTrips.map((item) => item.id), [visibleTrips]);
  const selectedVisibleIds = useMemo(
    () => visibleTripIds.filter((id) => selectedTripIds.has(id)),
    [visibleTripIds, selectedTripIds]
  );
  const allVisibleSelected =
    visibleTripIds.length > 0 && selectedVisibleIds.length === visibleTripIds.length;

  const toggleSelectTrip = (id: string) => {
    setSelectedTripIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    setSelectedTripIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        visibleTripIds.forEach((id) => next.delete(id));
      } else {
        visibleTripIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const handleSelectPendingHandover = () => {
    const next = new Set<string>();
    visibleTrips.forEach((item) => {
      if (!item.deliveryNoteHandedOver) next.add(item.id);
    });
    setSelectedTripIds(next);
  };

  const handleCommitBulkHandover = async (handedOver: boolean) => {
    if (selectedVisibleIds.length === 0) return;
    setBulkHandoverBusy(true);
    try {
      await handleBulkHandover(
        selectedVisibleIds,
        handedOver,
        handedOver ? bulkHandoverDate : ''
      );
      setSelectedTripIds(new Set());
    } finally {
      setBulkHandoverBusy(false);
    }
  };

  // Prefetch attachment thumbnails for visible ledger rows & cards
  useEffect(() => {
    if (!user) return;
    let active = true;
    const toFetch = visibleTrips.filter(
      (trip) =>
        trip.hasScan &&
        !trip.localScanDataUrl &&
        !scanCacheRef.current[trip.id] &&
        !inFlightScanIdsRef.current.has(trip.id)
    );
    if (toFetch.length === 0) return;

    toFetch.forEach((trip) => {
      inFlightScanIdsRef.current.add(trip.id);
      void fetchScanForTrip(trip).finally(() => {
        if (active) {
          inFlightScanIdsRef.current.delete(trip.id);
        }
      });
    });

    return () => {
      active = false;
    };
  }, [user, visibleTrips, fetchScanForTrip]);

  const summary = useMemo(() => computeReportSummary(visibleTrips), [visibleTrips]);
  const dieselSummary = useMemo(() => computeDieselSummary(dieselLogs), [dieselLogs]);

  const handleQuickExport = async (kind: 'jpeg' | 'pdf' | 'share') => {
    setQuickExportMessage('');
    const statusLabel =
      statusFilter === 'all'
        ? 'All Trips'
        : statusFilter === 'paid'
        ? 'Paid Trips'
        : statusFilter === 'unpaid'
        ? 'Unpaid Trips'
        : statusFilter === 'diesel_pending'
        ? 'Diesel Pending Trips'
        : 'Diesel Settled Trips';
    const scopeLabel =
      scopeFilter === 'all'
        ? ''
        : scopeFilter === 'local'
        ? 'Local (KSA) · '
        : 'International · ';
    const label = `${scopeLabel}${statusLabel}`;
    try {
      if (kind === 'jpeg') {
        const blob = await generateReportJpegBlob(visibleTrips, profile, label);
        triggerBlobDownload(blob, `my-fleet-manager-statement-${new Date().toISOString().slice(0, 10)}.jpg`);
        setQuickExportMessage('JPEG statement downloaded.');
      } else if (kind === 'pdf') {
        const blob = await generateReportPdfBlob(visibleTrips, profile, label);
        triggerBlobDownload(blob, `my-fleet-manager-statement-${new Date().toISOString().slice(0, 10)}.pdf`);
        setQuickExportMessage('PDF statement downloaded.');
      } else {
        const text = buildShareSummaryText(visibleTrips, profile, label);
        const jpegBlob = await generateReportJpegBlob(visibleTrips, profile, label);
        const file = new File([jpegBlob], `my-fleet-manager-statement.jpg`, { type: 'image/jpeg' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: 'My Fleet Manager Report', text, files: [file] });
        } else if (navigator.share) {
          await navigator.share({ title: 'My Fleet Manager Report', text });
        } else {
          await navigator.clipboard.writeText(text);
          setQuickExportMessage('Statement summary copied to clipboard.');
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setQuickExportMessage('Export failed. Try the Reports tab for more options.');
      }
    }
    setTimeout(() => setQuickExportMessage(''), 3000);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm text-slate-600 font-medium">{t.loadingWorkspace}</div>
      </div>
    );
  }

  if (biometricLocked && (user || guestMode) && enrolledPasskeys.length > 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Lock className="w-4 h-4 text-emerald-700 shrink-0" />
              <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 font-display truncate">
                {t.appBrand}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <LanguageSwitcher variant="header-light" />
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{user ? t.signOutBtn : t.exitBtn}</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
            <BiometricAuthCard
              mode="unlock"
              support={biometricSupport}
              enrolledPasskeys={enrolledPasskeys}
              busy={biometricBusy}
              error={biometricError}
              onAuthenticate={handleBiometricAuthenticate}
              onRemovePasskey={handleRemoveBiometricPasskey}
            />
            {user && (
              <p className="text-[11px] text-center text-slate-500">
                {user.email}
              </p>
            )}
          </div>
        </main>
      </div>
    );
  }

  if (adminRouteRequested && !isAdmin) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-amber-400/40 border-b-4 border-b-amber-500 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6 text-amber-300" />
          </div>
          <h1 className="text-lg font-extrabold tracking-tight text-white">
            Admin Sign-In Required
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {user
              ? `Signed in as ${effectiveEmail || 'another account'}. Please switch to the authorized admin Google account to open the Master Admin Control Panel.`
              : 'Sign in with your authorized admin Google account to open the Master Admin Control Panel.'}
          </p>
          {authError && (
            <div className="p-2.5 text-xs text-rose-200 bg-rose-950/80 border border-rose-500/40 rounded-lg">
              {authError}
            </div>
          )}
          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              disabled={authLoading}
              onClick={user ? handleSwitchAccount : handleSignInGoogle}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 bg-gradient-to-b from-amber-300 to-amber-500 border-b-2 border-amber-800 rounded-xl hover:brightness-105 disabled:opacity-60 cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              {authLoading
                ? t.connecting
                : user
                  ? 'Switch to Admin Google Account'
                  : 'Sign In with Google (Admin)'}
            </button>
            <button
              type="button"
              onClick={() => {
                setAdminRouteRequested(false);
                if (typeof window !== 'undefined') {
                  window.history.replaceState(null, '', '/');
                }
                setActiveView('ledger');
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-300 bg-white/5 border border-white/15 rounded-xl hover:bg-white/10 cursor-pointer"
            >
              Back to App
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!user && !guestMode) {
    const navigatePublic = (page: InfoPageKind) => {
      setPublicInfoPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        {siteConfig.announcementEnabled && siteConfig.announcementText.trim() && (
          <div
            className={`w-full px-3 py-2 text-center text-xs font-semibold border-b ${
              siteConfig.announcementTone === 'alert'
                ? 'bg-red-600 text-white border-red-700'
                : siteConfig.announcementTone === 'warning'
                ? 'bg-amber-400 text-slate-950 border-amber-500'
                : 'bg-sky-700 text-white border-sky-800'
            }`}
          >
            {siteConfig.announcementText}
          </div>
        )}
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-8">
            <button
              type="button"
              onClick={() => setPublicInfoPage(null)}
              className="text-base sm:text-lg font-bold tracking-tight text-slate-900 font-display truncate min-w-0 cursor-pointer text-start"
            >
              {siteConfig.appBrand || t.appBrand}
            </button>
            <span className="text-xs text-slate-500 hidden lg:inline whitespace-nowrap">
              {siteConfig.appSubtitle || t.appSubtitle}
            </span>
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 max-w-[75%] sm:max-w-none">
              <LanguageSwitcher variant="header-light" />
              {siteConfig.enablePwaInstall && <PWAInstallButton variant="header" />}
              <button
                type="button"
                disabled={authLoading}
                onClick={handleSignInGoogle}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 transition-colors min-w-0 max-w-[165px] sm:max-w-none cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="truncate">{authLoading ? t.connecting : t.signInWithGoogle}</span>
              </button>
            </div>
          </div>
        </header>

        {siteConfig.maintenanceMode ? (
          <main className="flex-1 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white border border-amber-300 border-b-4 border-b-amber-500 rounded-2xl p-6 text-center space-y-3 shadow-lg">
              <Lock className="w-10 h-10 text-amber-600 mx-auto" />
              <h1 className="text-lg font-bold text-slate-900">Maintenance Notice</h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {siteConfig.maintenanceMessage}
              </p>
              <button
                type="button"
                disabled={authLoading}
                onClick={handleSignInGoogle}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-white bg-slate-800 rounded-xl hover:bg-slate-900 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                {t.signInWithGoogle}
              </button>
            </div>
          </main>
        ) : publicInfoPage ? (
          <main className="flex-1 w-full px-3 sm:px-6 py-6 sm:py-10">
            <InfoPagesView
              page={publicInfoPage}
              isAuthenticated={false}
              siteConfig={siteConfig}
              pageOverrides={pageOverrides}
              onNavigate={(view) => {
                if (isInfoPageKind(view)) {
                  navigatePublic(view);
                } else {
                  setPublicInfoPage(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              onBack={() => setPublicInfoPage(null)}
            />
          </main>
        ) : (
          <main className="flex-1 flex flex-col items-center justify-center p-3 sm:p-8 gap-4 sm:gap-6">
            <div className="max-w-4xl w-full bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-6 relative min-h-[190px] sm:min-h-[240px] bg-slate-900">
                {!bannerImgFailed ? (
                  <img
                    src="/src/assets/images/shacman_mercedes_parked_1795724128245.jpg"
                    alt="Shacman and Mercedes-Benz heavy trucks parked side by side in Saudi Arabia"
                    referrerPolicy="no-referrer"
                    onError={() => setBannerImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-slate-900 to-emerald-950 flex items-center justify-center">
                    <Truck className="w-12 h-12 text-emerald-400" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
                <div className="absolute bottom-4 start-4 end-4 sm:bottom-5 sm:start-5 sm:end-5 text-white space-y-1">
                  <p className="text-[11px] sm:text-xs font-mono text-emerald-300">{t.ksaTransportTag}</p>
                  <p className="text-xs sm:text-sm text-slate-200">
                    {t.privateCloudDesc}
                  </p>
                </div>
              </div>

              <div className="md:col-span-6 p-4 sm:p-7 flex flex-col justify-center space-y-4">
                <div className="space-y-1.5">
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-snug">
                    {t.signInHeading}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {t.signInDesc}
                  </p>
                </div>

                {authError && (
                  <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                    {authError}
                  </div>
                )}

                {siteConfig.enableBiometricLogin && (
                  <>
                    <BiometricAuthCard
                      mode="login"
                      support={biometricSupport}
                      enrolledPasskeys={enrolledPasskeys}
                      busy={biometricBusy}
                      error={biometricError}
                      onAuthenticate={handleBiometricAuthenticate}
                      onSetupPasskey={handleBiometricSetupFromLogin}
                      onRemovePasskey={handleRemoveBiometricPasskey}
                    />

                    <div className="relative flex items-center py-0.5">
                      <div className="flex-grow border-t border-slate-200" />
                      <span className="mx-3 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                        {t.biometricOrDivider}
                      </span>
                      <div className="flex-grow border-t border-slate-200" />
                    </div>
                  </>
                )}

                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={handleSignInGoogle}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    {authLoading ? t.openingGoogle : t.continueGoogle}
                  </button>

                  {siteConfig.enableGuestMode && (
                    <button
                      type="button"
                      onClick={handleStartGuestSession}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                    >
                      {t.startGuest}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="max-w-4xl w-full">
              <GoogleAdSlot
                placement="public"
                label="Google AdSense · Welcome & Directory Space"
                siteConfig={siteConfig}
              />
            </div>
          </main>
        )}

        {!siteConfig.maintenanceMode && (
          <div className="w-full max-w-[1440px] mx-auto px-3 sm:px-6 pb-4">
            <GoogleAdSlot
              placement="footer"
              label="Google AdSense · Above-Footer Leaderboard"
              siteConfig={siteConfig}
            />
          </div>
        )}

        <SiteFooter
          currentPage={publicInfoPage}
          siteConfig={siteConfig}
          visitorCount={visitorCount}
          onNavigate={navigatePublic}
          onGoHome={() => {
            setPublicInfoPage(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </div>
    );
  }

  if (siteConfig.maintenanceMode && !isAdmin) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-amber-300 border-b-4 border-b-amber-500 rounded-2xl p-6 text-center space-y-4 shadow-xl">
          <Lock className="w-10 h-10 text-amber-600 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900">Maintenance in Progress</h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {siteConfig.maintenanceMessage}
          </p>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 border border-slate-300 rounded-xl hover:bg-slate-200 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t.signOutBtn}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-sky-50/40 to-emerald-50/40 text-slate-900 flex flex-col overflow-x-hidden">
      {siteConfig.announcementEnabled && siteConfig.announcementText.trim() && (
        <div
          className={`w-full px-3 py-1.5 text-center text-xs font-semibold border-b ${
            siteConfig.announcementTone === 'alert'
              ? 'bg-red-600 text-white border-red-700'
              : siteConfig.announcementTone === 'warning'
              ? 'bg-amber-400 text-slate-950 border-amber-500'
              : 'bg-sky-700 text-white border-sky-800'
          }`}
        >
          {siteConfig.announcementText}
        </div>
      )}
      {/* Unified 3D Top Header Panel (Compact Fleet Banner on top + Navigation Bar below) */}
      <header className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white border-b-4 border-emerald-500/80 relative z-30 shadow-[0_14px_34px_-8px_rgba(15,23,42,0.5)]">
        {/* Compact Fleet Truck Banner, Driver Profile & Cloud Backup */}
        <div className="w-full px-3 sm:px-6 pt-2.5 pb-2">
          <div className="bg-white/95 text-slate-900 rounded-xl border border-white/25 border-b-3 border-b-emerald-500 shadow-[0_10px_24px_-8px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col">
            {/* Top Strip: 3D Highway Road with Scrolling Left-to-Right 3D Flatbed Truck + Fleet Title */}
            <div dir="ltr" className="w-full relative min-h-[52px] sm:min-h-[56px] px-3 py-2 sm:px-4 bg-gradient-to-b from-slate-950 via-sky-950 to-slate-900 border-b border-emerald-500/40 flex items-center justify-between gap-2 text-white overflow-hidden">
              {/* Horizon Glow & Guardrail */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-sky-400/10 to-transparent"
              />
              {/* 3D Asphalt Road Surface */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[23px] sm:h-[25px] bg-gradient-to-b from-slate-700 via-slate-800 to-slate-950 border-t border-slate-400/40 shadow-[inset_0_3px_6px_rgba(0,0,0,0.45)]"
              >
                {/* Animated Highway Lane Dashes */}
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] animate-road-dashes opacity-85" />
                {/* Bottom Curb Highlight */}
                <div className="absolute inset-x-0 bottom-0 h-[2px] bg-emerald-400/30" />
              </div>

              {/* Animated 3D Flatbed Semi-Truck (or Custom Uploaded Truck Image / GIF) Scrolling Left -> Right on the Road */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[3px] z-[5] animate-flatbed-drive will-change-transform"
              >
                {!scrollingTruckImgFailed ? (
                  <img
                    src={profile.scrollingTruckImageUrl || DEFAULT_SCROLLING_TRUCK_SRC}
                    alt={profile.fleetTitle || 'Semi-truck with cargo container'}
                    referrerPolicy="no-referrer"
                    onError={() => setScrollingTruckImgFailed(true)}
                    className="h-[40px] sm:h-[45px] w-auto max-w-[185px] object-contain animate-truck-bounce drop-shadow-[0_4px_6px_rgba(0,0,0,0.65)]"
                  />
                ) : (
                  <svg
                    viewBox="0 0 190 48"
                    className="w-[154px] h-[39px] sm:w-[176px] sm:h-[44px] animate-truck-bounce drop-shadow-[0_4px_6px_rgba(0,0,0,0.65)]"
                  >
                    <defs>
                      <linearGradient id="cabBody3d" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#34d399" />
                        <stop offset="45%" stopColor="#059669" />
                        <stop offset="100%" stopColor="#064e3b" />
                      </linearGradient>
                      <linearGradient id="cabRoof3d" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#6ee7b7" />
                        <stop offset="100%" stopColor="#10b981" />
                      </linearGradient>
                      <linearGradient id="windshield3d" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#bae6fd" />
                        <stop offset="45%" stopColor="#0284c7" />
                        <stop offset="100%" stopColor="#0f172a" />
                      </linearGradient>
                      <linearGradient id="flatbedDeck3d" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#e2e8f0" />
                        <stop offset="50%" stopColor="#94a3b8" />
                        <stop offset="100%" stopColor="#334155" />
                      </linearGradient>
                      <linearGradient id="cargoCrate3d" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#fde68a" />
                        <stop offset="45%" stopColor="#d97706" />
                        <stop offset="100%" stopColor="#78350f" />
                      </linearGradient>
                      <linearGradient id="steelLoad3d" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#e0f2fe" />
                        <stop offset="50%" stopColor="#64748b" />
                        <stop offset="100%" stopColor="#1e293b" />
                      </linearGradient>
                      <linearGradient id="headlightBeam" x1="0" y1="0.5" x2="1" y2="0.5">
                        <stop offset="0%" stopColor="rgba(254, 240, 138, 0.75)" />
                        <stop offset="100%" stopColor="rgba(254, 240, 138, 0)" />
                      </linearGradient>
                    </defs>

                    {/* 3D Road Contact Shadow */}
                    <ellipse cx="92" cy="44" rx="82" ry="3" fill="rgba(2, 6, 23, 0.65)" />

                    {/* Headlight Beam Ahead */}
                    <polygon points="172,30 190,24 190,39 172,35" fill="url(#headlightBeam)" />

                    {/* Flatbed Chassis Underframe */}
                    <rect x="10" y="31" width="112" height="4" rx="1" fill="#1e293b" />
                    <rect x="6" y="29" width="4" height="7" rx="1" fill="#0f172a" />

                    {/* Strapped Cargo on Flatbed Deck */}
                    {/* Pallet Base */}
                    <rect x="16" y="25" width="38" height="2.5" rx="0.5" fill="#92400e" />
                    <rect x="59" y="25" width="42" height="2.5" rx="0.5" fill="#92400e" />
                    {/* Rear 3D Cargo Crate */}
                    <polygon points="17,13 50,13 53,15 20,15" fill="#fef3c7" />
                    <rect x="17" y="15" width="35" height="10" rx="1" fill="url(#cargoCrate3d)" stroke="#92400e" strokeWidth="0.6" />
                    <line x1="25" y1="15" x2="25" y2="25" stroke="#f97316" strokeWidth="1.3" />
                    <line x1="43" y1="15" x2="43" y2="25" stroke="#f97316" strokeWidth="1.3" />
                    {/* Front 3D Steel Cargo Pipes / Container */}
                    <rect x="60" y="16" width="40" height="9" rx="1.5" fill="url(#steelLoad3d)" stroke="#334155" strokeWidth="0.6" />
                    <rect x="62" y="12.5" width="36" height="4" rx="1.5" fill="url(#steelLoad3d)" stroke="#475569" strokeWidth="0.5" />
                    <line x1="68" y1="12.5" x2="68" y2="27" stroke="#fb923c" strokeWidth="1.4" />
                    <line x1="91" y1="12.5" x2="91" y2="27" stroke="#fb923c" strokeWidth="1.4" />

                    {/* 3D Flatbed Deck & Reflective Hazard Side Rail */}
                    <rect x="8" y="27" width="112" height="4.5" rx="1" fill="url(#flatbedDeck3d)" stroke="#475569" strokeWidth="0.5" />
                    {/* Reflective Red/White Stripes */}
                    <rect x="12" y="29" width="8" height="1.8" fill="#ef4444" />
                    <rect x="20" y="29" width="8" height="1.8" fill="#f8fafc" />
                    <rect x="34" y="29" width="8" height="1.8" fill="#ef4444" />
                    <rect x="42" y="29" width="8" height="1.8" fill="#f8fafc" />
                    <rect x="58" y="29" width="8" height="1.8" fill="#ef4444" />
                    <rect x="66" y="29" width="8" height="1.8" fill="#f8fafc" />
                    <rect x="84" y="29" width="8" height="1.8" fill="#ef4444" />
                    <rect x="92" y="29" width="8" height="1.8" fill="#f8fafc" />
                    {/* Tail Light */}
                    <rect x="8" y="28" width="2.2" height="2.8" rx="0.5" fill="#ef4444" />

                    {/* Fifth-Wheel Hitch & Fuel Tank */}
                    <rect x="115" y="29" width="14" height="5" rx="1.5" fill="#94a3b8" stroke="#475569" strokeWidth="0.6" />
                    <rect x="135" y="30" width="14" height="6" rx="1.5" fill="#cbd5e1" stroke="#475569" strokeWidth="0.6" />

                    {/* Chrome Vertical Exhaust Stack */}
                    <rect x="122" y="5" width="2.8" height="23" rx="1" fill="#e2e8f0" stroke="#64748b" strokeWidth="0.5" />
                    <circle cx="121" cy="3.5" r="1.8" fill="rgba(226, 232, 240, 0.45)" />
                    <circle cx="117" cy="2" r="2.2" fill="rgba(226, 232, 240, 0.25)" />

                    {/* 3D Tractor Cab */}
                    {/* Aero Roof Fairing */}
                    <path d="M126 11 L154 7 L166 12 L166 14 L126 14 Z" fill="url(#cabRoof3d)" />
                    {/* Amber Roof Beacons */}
                    <rect x="155" y="6.2" width="3.5" height="1.8" rx="0.7" fill="#fbbf24" />
                    {/* Main Cab Body */}
                    <path d="M126 13 L166 13 Q171 13 172 19 L174 32 L126 32 Z" fill="url(#cabBody3d)" stroke="#065f46" strokeWidth="0.6" />
                    {/* Cab Door Seam & Silver Stripe */}
                    <rect x="126" y="25" width="46" height="2.2" fill="#e2e8f0" opacity="0.85" />
                    <rect x="142" y="15" width="12" height="15" rx="1" fill="none" stroke="#064e3b" strokeWidth="0.6" />
                    {/* 3D Windshield & Side Window */}
                    <path d="M156 14.5 L167 14.5 Q169.5 14.5 170 19 L170.5 22 L156 22 Z" fill="url(#windshield3d)" />
                    <path d="M144 15.2 L153.5 15.2 L153.5 22 L144 22 Z" fill="url(#windshield3d)" />
                    {/* Side Mirror */}
                    <rect x="154" y="16" width="1.8" height="5" rx="0.6" fill="#1e293b" />
                    {/* Front Chrome Grille & Bumper */}
                    <rect x="169" y="23.5" width="4.2" height="6.5" rx="0.8" fill="#cbd5e1" stroke="#475569" strokeWidth="0.5" />
                    <line x1="169.5" y1="25.2" x2="172.8" y2="25.2" stroke="#334155" strokeWidth="0.6" />
                    <line x1="169.5" y1="27" x2="172.8" y2="27" stroke="#334155" strokeWidth="0.6" />
                    <line x1="169.5" y1="28.8" x2="172.8" y2="28.8" stroke="#334155" strokeWidth="0.6" />
                    {/* Glowing Headlight & Bumper */}
                    <rect x="171.2" y="30.5" width="3.5" height="3.2" rx="0.8" fill="#fef08a" />
                    <rect x="167" y="33.2" width="8.5" height="3.2" rx="1" fill="#334155" />

                    {/* 4 Spinning 3D Alloy Wheels */}
                    {[25, 42, 128, 160].map((cx) => (
                      <g key={cx} className="animate-wheel-spin">
                        <circle cx={cx} cy="38" r="6.3" fill="#0f172a" stroke="#334155" strokeWidth="0.8" />
                        <circle cx={cx} cy="38" r="3.6" fill="#e2e8f0" stroke="#64748b" strokeWidth="0.6" />
                        <line x1={cx - 3.2} y1="38" x2={cx + 3.2} y2="38" stroke="#475569" strokeWidth="1" />
                        <line x1={cx} y1="34.8" x2={cx} y2="41.2" stroke="#475569" strokeWidth="1" />
                        <circle cx={cx} cy="38" r="1.4" fill="#059669" />
                      </g>
                    ))}
                  </svg>
                )}
              </div>

              {/* Fleet Title Overlay Pill (Always Crisp & Clickable Above Road) */}
              <div className="relative z-10 flex items-center gap-1.5 min-w-0">
                {editingFleetTitle ? (
                  <div className="flex items-center gap-1 bg-slate-950/85 backdrop-blur-sm px-2 py-1 rounded-lg border border-white/20 shadow-md">
                    <input
                      type="text"
                      maxLength={VALIDATION_BOUNDS.fleetTitleMaxLength}
                      value={fleetTitleDraft}
                      onChange={(e) => setFleetTitleDraft(e.target.value)}
                      placeholder="Fleet name"
                      className="w-36 sm:w-48 min-w-0 px-2 py-0.5 text-xs font-medium text-slate-900 bg-white rounded-md border border-slate-300 shadow-sm focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleQuickSaveFleetTitle()}
                      aria-label="Save fleet name"
                      className="p-1 bg-emerald-500 hover:bg-emerald-600 rounded-md text-white border-b-2 border-emerald-800 shrink-0 cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingFleetTitle(false)}
                      aria-label="Cancel editing fleet name"
                      className="p-1 bg-slate-700 hover:bg-slate-600 rounded-md text-white border-b-2 border-slate-900 shrink-0 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 min-w-0 bg-slate-950/75 backdrop-blur-sm px-2.5 py-1 rounded-lg border border-white/15 shadow-md">
                    <Truck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span className="text-xs font-bold tracking-wide truncate drop-shadow">
                      {profile.fleetTitle ?? ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setFleetTitleDraft(profile.fleetTitle ?? '');
                        setEditingFleetTitle(true);
                      }}
                      title="Edit banner name"
                      aria-label="Edit banner name"
                      className="p-1 rounded bg-white/15 hover:bg-white/25 text-white border border-white/20 shrink-0 cursor-pointer"
                    >
                      <Pencil className="w-2.5 h-2.5" />
                    </button>
                    {profile.fleetTitle && (
                      <button
                        type="button"
                        onClick={() => void handleQuickDeleteFleetTitle()}
                        title="Delete banner name"
                        aria-label="Delete banner name"
                        className="p-1 rounded bg-rose-600/80 hover:bg-rose-600 text-white border border-white/20 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Strip: Compact 3D Truck Banner + Driver Identity + 3D Truck Plate + Cloud Backup */}
            <div className="w-full px-2.5 py-1.5 sm:px-3.5 sm:py-1.5 bg-gradient-to-br from-white via-sky-50/45 to-emerald-50/55 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2">
              {/* Driver Identity + Tiny 3D Truck Banner + 3D Truck Plate Cluster */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                {/* Tiny 3D Truck Banner Thumbnail (Display Only — Upload in Settings) */}
                <div
                  className={`w-12 h-8 sm:w-16 sm:h-9 rounded-lg overflow-hidden border border-white border-b-2 border-b-emerald-600 shadow-[0_4px_10px_-3px_rgba(15,23,42,0.3)] ring-1 ring-emerald-500/30 shrink-0 ${
                    profile.bannerImageUrl
                      ? 'bg-slate-900'
                      : 'bg-gradient-to-b from-sky-700 via-sky-100 to-slate-700'
                  }`}
                >
                  {!bannerImgFailed ? (
                    <img
                      src={profile.bannerImageUrl || HIGHWAY_BANNER_SRC}
                      alt={profile.fleetTitle || 'Saudi Arabian freight truck'}
                      referrerPolicy="no-referrer"
                      onError={() => setBannerImgFailed(true)}
                      className={
                        profile.bannerImageUrl
                          ? 'w-full h-full object-cover'
                          : 'w-full h-full object-contain p-0.5 drop-shadow-[0_2px_4px_rgba(15,23,42,0.45)]'
                      }
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-slate-900 to-emerald-950 flex items-center justify-center">
                      <Truck className="w-3.5 h-3.5 text-emerald-400" />
                    </div>
                  )}
                </div>

                {/* Driver Avatar */}
                {!avatarImgFailed ? (
                  <img
                    src={profile.avatarImageUrl || user?.photoURL || DRIVER_AVATAR_SRC}
                    alt={profile.driverName || 'Fleet driver'}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarImgFailed(true)}
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-cover border border-white shadow-[0_3px_8px_-2px_rgba(15,23,42,0.28)] ring-1 ring-emerald-500/30 shrink-0"
                  />
                ) : (
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center shadow-sm shrink-0">
                    {(profile.driverName || 'D').slice(0, 1).toUpperCase()}
                  </div>
                )}

                <div className="min-w-[110px] flex-1">
                  <div className="flex items-center gap-1 min-w-0">
                    <p className="text-[11px] sm:text-xs font-bold text-slate-900 truncate leading-tight">
                      {profile.driverName || 'Saudi Fleet Driver'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setProfileModalOpen(true)}
                      title="Edit Driver & Truck Profile"
                      aria-label="Edit Driver & Truck Profile"
                      className="p-0.5 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 border-b-2 rounded-md transition-all shrink-0 cursor-pointer"
                    >
                      <UserCog className="w-2.5 h-2.5" />
                    </button>
                  </div>
                  <p className="text-[10px] font-medium text-slate-600 truncate leading-tight">
                    {profile.transportCompany || t.transportDeptNotSet}
                    {profile.phone ? ` · ${profile.phone}` : ''}
                  </p>
                  {syncMessage && (
                    <p className="text-[10px] text-emerald-700 font-semibold truncate leading-tight">{syncMessage}</p>
                  )}
                </div>

                {/* 3D Saudi Truck Plate Number Badge (Display Only — Edit in Settings) */}
                <div className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-lg bg-gradient-to-b from-amber-100 via-white to-amber-50 border border-amber-400 border-b-2 border-b-amber-600 shadow-[0_4px_10px_-3px_rgba(245,158,11,0.4)] shrink-0 max-w-full">
                  <span className="px-1 py-0.5 text-[8px] font-black tracking-tight bg-emerald-700 text-white rounded shrink-0 leading-none">
                    KSA
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-mono font-extrabold text-slate-900 tracking-wide truncate max-w-[105px] sm:max-w-none leading-tight">
                    {profile.truckPlate || t.noPlate}
                  </span>
                </div>
              </div>

              {/* Cloud Backup & Account Controls */}
              <div
                ref={cloudSectionRef}
                className="pt-1.5 sm:pt-0 border-t sm:border-t-0 sm:border-s border-slate-200/80 sm:ps-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 sm:gap-2 shrink-0"
              >
                <div className="min-w-0 flex-1 sm:flex-initial">
                  <div className="flex items-center gap-1 flex-wrap">
                    {user ? (
                      <Cloud className="w-3 h-3 text-emerald-600 shrink-0" />
                    ) : (
                      <CloudOff className="w-3 h-3 text-amber-600 shrink-0" />
                    )}
                    <span className="text-[10px] font-bold text-slate-800 truncate leading-tight">
                      {user ? t.cloudSynced : t.cloudLocal}
                    </span>
                    {biometricToken && (
                      <span
                        title={t.biometricVerifiedBadge}
                        className="inline-flex items-center gap-0.5 px-1 py-0.5 text-[9px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 rounded leading-none shrink-0"
                      >
                        <ScanFace className="w-2.5 h-2.5" />
                        <Fingerprint className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 truncate max-w-[140px] leading-tight">
                    {user ? user.email : biometricVerifiedCred?.email || t.signInForCloud}
                  </p>
                  {authError && <p className="text-[10px] text-rose-700 break-words leading-tight">{authError}</p>}
                </div>

                {user ? (
                  <div className="flex items-center gap-1 shrink-0">
                    {enrolledPasskeys.length > 0 && (
                      <button
                        type="button"
                        onClick={handleLockAppNow}
                        title={t.biometricLockBtn}
                        aria-label={t.biometricLockBtn}
                        className="inline-flex items-center justify-center gap-1 px-1.5 py-1 text-[10px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 border-b-2 border-b-emerald-400 rounded-md hover:bg-emerald-100 active:translate-y-0.5 transition-all cursor-pointer"
                      >
                        <Lock className="w-2.5 h-2.5 shrink-0" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={authLoading}
                      onClick={handleSwitchAccount}
                      className="inline-flex items-center justify-center gap-1 px-1.5 sm:px-2 py-1 text-[10px] font-semibold text-sky-800 bg-sky-50 border border-sky-200 border-b-2 border-b-sky-400 rounded-md hover:bg-sky-100 active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <LogIn className="w-2.5 h-2.5 shrink-0" />
                      {t.switchBtn}
                    </button>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="inline-flex items-center justify-center gap-1 px-1.5 sm:px-2 py-1 text-[10px] font-semibold text-rose-800 bg-rose-50 border border-rose-200 border-b-2 border-b-rose-400 rounded-md hover:bg-rose-100 active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <LogOut className="w-2.5 h-2.5 shrink-0" />
                      {t.signOutBtn}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 shrink-0">
                    {enrolledPasskeys.length > 0 && (
                      <button
                        type="button"
                        onClick={handleLockAppNow}
                        title={t.biometricLockBtn}
                        aria-label={t.biometricLockBtn}
                        className="inline-flex items-center justify-center gap-1 px-1.5 py-1 text-[10px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 border-b-2 border-b-emerald-400 rounded-md hover:bg-emerald-100 active:translate-y-0.5 transition-all cursor-pointer"
                      >
                        <Lock className="w-2.5 h-2.5 shrink-0" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={authLoading}
                      onClick={handleSignInGoogle}
                      className="inline-flex items-center justify-center gap-1 px-2 sm:px-2.5 py-1 text-[10px] font-bold text-white bg-gradient-to-b from-sky-500 to-indigo-700 border-b-2 border-indigo-900 rounded-md shadow-sm hover:brightness-105 active:translate-y-0.5 disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <LogIn className="w-2.5 h-2.5 shrink-0" />
                      {authLoading
                        ? t.connecting
                        : biometricVerifiedCred?.authMode === 'google'
                          ? t.biometricCloudReconnectBtn
                          : t.signInBtn}
                    </button>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="inline-flex items-center justify-center gap-1 px-1.5 sm:px-2 py-1 text-[10px] font-semibold text-slate-700 bg-white border border-slate-300 border-b-2 rounded-md hover:bg-slate-50 active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <LogOut className="w-2.5 h-2.5 shrink-0" />
                      {t.exitBtn}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Row Shifted Below Fleet Banner */}
        <div className="w-full px-2.5 sm:px-6 h-13 sm:h-14 flex items-center justify-between gap-2 sm:gap-6 border-t border-white/10 min-w-0">
          {/* Left Zone: Mobile 3-Dots Pages Menu + Direct Admin Trigger (Admin Only) */}
          <div className="flex items-center gap-1.5 sm:gap-2 relative shrink-0">
            <div className="md:hidden flex items-center gap-1.5 relative">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Open all pages menu"
                aria-expanded={mobileMenuOpen}
                className="p-2 text-white bg-white/10 hover:bg-white/20 border border-white/20 border-b-2 rounded-xl shadow-sm active:translate-y-0.5 transition-all cursor-pointer"
              >
                <MoreVertical className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setAdminTargetTab('overview');
                    setActiveView('admin');
                    setMobileMenuOpen(false);
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-extrabold rounded-xl border-b-2 transition-all cursor-pointer shrink-0 ${
                    activeView === 'admin'
                      ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-amber-800 shadow-[0_4px_12px_rgba(245,158,11,0.45)]'
                      : 'bg-amber-400/20 text-amber-200 border border-amber-400/40 hover:bg-amber-400/30 hover:text-white'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span>Admin</span>
                </button>
              )}

              {mobileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute start-0 top-full mt-2 w-64 bg-white text-slate-900 border border-slate-200 border-b-4 border-b-emerald-600 rounded-2xl shadow-[0_18px_40px_-10px_rgba(15,23,42,0.35)] z-50 py-2">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                        {t.allPages}
                      </p>
                    </div>
                    {(
                      [
                        ...(isAdmin || siteConfig.enableTripsModule
                          ? [{ id: 'ledger' as const, label: t.navTripsLedger }]
                          : []),
                        ...(isAdmin || siteConfig.enableDieselModule
                          ? [{ id: 'diesel' as const, label: t.navDieselHisab }]
                          : []),
                        ...(isAdmin || siteConfig.enableMokhalphaModule
                          ? [{ id: 'mokhalpha' as const, label: t.navMokhalphaLog }]
                          : []),
                        ...(isAdmin || siteConfig.enableReportsModule
                          ? [{ id: 'reports' as const, label: t.navReportsExport }]
                          : []),
                        { id: 'settings' as const, label: t.navSettingsProfile },
                      ]
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveView(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full text-start px-4 py-3 text-sm font-medium flex items-center justify-between transition-colors cursor-pointer ${
                          activeView === item.id
                            ? 'bg-emerald-50 text-emerald-800 font-semibold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span>{item.label}</span>
                        {activeView === item.id && (
                          <Check className="w-4 h-4 text-emerald-700" />
                        )}
                      </button>
                    ))}
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setAdminTargetTab('overview');
                          setActiveView('admin');
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full text-start px-4 py-3 text-sm font-bold flex items-center justify-between transition-colors cursor-pointer ${
                          activeView === 'admin'
                            ? 'bg-amber-50 text-amber-900'
                            : 'text-amber-800 hover:bg-amber-50/70'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Shield className="w-4 h-4 text-amber-600" />
                          Admin Control Panel
                        </span>
                        {activeView === 'admin' && <Check className="w-4 h-4 text-amber-700" />}
                      </button>
                    )}
                    <div className="my-1 border-t border-slate-100" />
                    {(
                      [
                        { id: 'about', label: t.navAboutUs },
                        { id: 'contact', label: t.navContactUs },
                        { id: 'privacy', label: t.navPrivacyPolicy },
                        { id: 'disclaimer', label: t.navDisclaimer },
                        { id: 'terms', label: t.navTerms },
                        { id: 'sitemap', label: t.navSitemap },
                      ] as const
                    )
                      .filter((item) => isAdmin || !siteConfig.hiddenFooterPages.includes(item.id))
                      .map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveView(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full text-start px-4 py-2.5 text-sm font-medium flex items-center justify-between transition-colors cursor-pointer ${
                          activeView === item.id
                            ? 'bg-emerald-50 text-emerald-800 font-semibold'
                            : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span>{item.label}</span>
                        {activeView === item.id && (
                          <Check className="w-4 h-4 text-emerald-700" />
                        )}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Center Zone: Desktop clean 3D-accented nav links */}
          <nav className="hidden md:flex items-center gap-1.5 lg:gap-2.5 text-xs lg:text-sm font-semibold min-w-0 flex-1 overflow-x-auto no-scrollbar py-1">
            {(isAdmin || siteConfig.enableTripsModule) && (
              <button
                type="button"
                onClick={() => setActiveView('ledger')}
                className={`px-2.5 lg:px-3.5 py-1.5 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'ledger'
                    ? 'bg-gradient-to-b from-sky-400 to-sky-600 text-white border-b-2 border-sky-800 shadow-[0_4px_12px_rgba(56,189,248,0.35)]'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                {t.navTripsLedger}
              </button>
            )}
            {(isAdmin || siteConfig.enableDieselModule) && (
              <button
                type="button"
                onClick={() => setActiveView('diesel')}
                className={`px-2.5 lg:px-3.5 py-1.5 rounded-xl transition-all whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${
                  activeView === 'diesel'
                    ? 'bg-gradient-to-b from-amber-400 to-amber-600 text-white border-b-2 border-amber-800 shadow-[0_4px_12px_rgba(245,158,11,0.4)]'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                <Fuel className="w-3.5 h-3.5" />
                {t.navDieselHisab}
              </button>
            )}
            {(isAdmin || siteConfig.enableMokhalphaModule) && (
              <button
                type="button"
                onClick={() => setActiveView('mokhalpha')}
                className={`px-2.5 lg:px-3.5 py-1.5 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'mokhalpha'
                    ? 'bg-gradient-to-b from-orange-400 to-rose-600 text-white border-b-2 border-rose-800 shadow-[0_4px_12px_rgba(244,63,94,0.35)]'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                {t.navMokhalphaLog}
              </button>
            )}
            {(isAdmin || siteConfig.enableReportsModule) && (
              <button
                type="button"
                onClick={() => setActiveView('reports')}
                className={`px-2.5 lg:px-3.5 py-1.5 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'reports'
                    ? 'bg-gradient-to-b from-indigo-400 to-indigo-600 text-white border-b-2 border-indigo-800 shadow-[0_4px_12px_rgba(99,102,241,0.35)]'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                {t.navReportsExport}
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveView('settings')}
              className={`px-2.5 lg:px-3.5 py-1.5 rounded-xl transition-all whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${
                activeView === 'settings'
                  ? 'bg-gradient-to-b from-teal-400 to-emerald-600 text-white border-b-2 border-emerald-800 shadow-[0_4px_12px_rgba(16,185,129,0.35)]'
                  : 'text-slate-200 hover:text-white hover:bg-white/10'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              {t.navSettings}
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setAdminTargetTab('overview');
                  setActiveView('admin');
                }}
                className={`px-2.5 lg:px-3.5 py-1.5 rounded-xl transition-all whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${
                  activeView === 'admin'
                    ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-b-2 border-amber-800 shadow-[0_4px_12px_rgba(245,158,11,0.45)]'
                    : 'bg-amber-400/20 text-amber-200 border border-amber-400/40 hover:bg-amber-400/30 hover:text-white'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin</span>
                <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-md bg-emerald-500/25 text-emerald-100 border border-emerald-400/40">
                  {onlineUsers.length} Online
                </span>
              </button>
            )}
          </nav>

          {/* Right Zone: Language Switcher + Admin Edit Site + Install App + Scan & Log Trip inside Navigation Bar */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 md:flex-initial justify-end">
            <LanguageSwitcher variant="header-dark" />
            {isAdmin && (
              <button
                type="button"
                onClick={handleToggleQuickSiteEditor}
                title="Edit Brand, Header, Announcement & Footer"
                className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-bold rounded-xl border-b-2 transition-all shrink-0 cursor-pointer ${
                  siteQuickEditOpen
                    ? 'bg-amber-400 text-slate-950 border-amber-700'
                    : 'bg-white/10 text-amber-200 border border-amber-300/40 hover:bg-white/20 hover:text-white'
                }`}
              >
                <Pencil className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{siteQuickEditOpen ? 'Close Edit' : 'Edit Site'}</span>
              </button>
            )}
            {siteConfig.enablePwaInstall && <PWAInstallButton variant="header" />}
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-5 py-1.5 text-[11px] sm:text-sm font-bold text-white bg-gradient-to-b from-emerald-400 via-emerald-500 to-emerald-700 border border-emerald-300/40 border-b-4 border-b-emerald-900 rounded-xl shadow-[0_6px_18px_-3px_rgba(16,185,129,0.55)] hover:brightness-105 active:translate-y-0.5 transition-all min-w-0 max-w-full cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="truncate">{t.scanAndLogTrip}</span>
            </button>
          </div>
        </div>

        {isAdmin && siteQuickEditOpen && (
          <form
            onSubmit={handleSaveQuickSiteEditor}
            className="w-full px-3 sm:px-6 py-3 bg-slate-900 border-t border-amber-400/50 text-white space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-300">
                Quick Site & Global Text Editor
              </span>
              <button
                type="button"
                onClick={() => setSiteQuickEditOpen(false)}
                className="p-1 rounded-md bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
              <input
                type="text"
                required
                maxLength={VALIDATION_BOUNDS.appBrandMaxLength}
                value={siteQuickBrand}
                onChange={(e) => setSiteQuickBrand(e.target.value)}
                placeholder="Website Brand Name"
                className="px-2.5 py-1.5 rounded-lg bg-white text-slate-900 border border-slate-300"
              />
              <input
                type="text"
                maxLength={VALIDATION_BOUNDS.appSubtitleMaxLength}
                value={siteQuickSubtitle}
                onChange={(e) => setSiteQuickSubtitle(e.target.value)}
                placeholder="Website Subtitle"
                className="px-2.5 py-1.5 rounded-lg bg-white text-slate-900 border border-slate-300"
              />
              <input
                type="email"
                maxLength={VALIDATION_BOUNDS.supportEmailMaxLength}
                value={siteQuickSupportEmail}
                onChange={(e) => setSiteQuickSupportEmail(e.target.value)}
                placeholder="Support Email"
                className="px-2.5 py-1.5 rounded-lg bg-white text-slate-900 border border-slate-300 font-mono"
              />
              <input
                type="text"
                required
                maxLength={VALIDATION_BOUNDS.footerDomainLabelMaxLength}
                value={siteQuickDomainLabel}
                onChange={(e) => setSiteQuickDomainLabel(e.target.value)}
                placeholder="Footer Domain Link"
                className="px-2.5 py-1.5 rounded-lg bg-white text-slate-900 border border-slate-300 font-mono"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2 text-xs items-center">
              <input
                type="text"
                maxLength={VALIDATION_BOUNDS.footerCopyrightPrefixMaxLength}
                value={siteQuickCopyrightPrefix}
                onChange={(e) => setSiteQuickCopyrightPrefix(e.target.value)}
                placeholder="Footer Copyright Prefix"
                className="lg:col-span-4 px-2.5 py-1.5 rounded-lg bg-white text-slate-900 border border-slate-300"
              />
              <label className="lg:col-span-2 inline-flex items-center gap-1.5 font-semibold text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={siteQuickAnnouncementEnabled}
                  onChange={(e) => setSiteQuickAnnouncementEnabled(e.target.checked)}
                  className="w-4 h-4 accent-amber-400 cursor-pointer"
                />
                <span>Top Notice</span>
              </label>
              <input
                type="text"
                maxLength={VALIDATION_BOUNDS.announcementTextMaxLength}
                value={siteQuickAnnouncementText}
                onChange={(e) => setSiteQuickAnnouncementText(e.target.value)}
                placeholder="Announcement bar message..."
                className="lg:col-span-4 px-2.5 py-1.5 rounded-lg bg-white text-slate-900 border border-slate-300"
              />
              <div className="lg:col-span-2 flex justify-end gap-1.5">
                <button
                  type="submit"
                  disabled={siteQuickSaving}
                  className="px-3 py-1.5 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {siteQuickSaving ? 'Saving...' : 'Save Site'}
                </button>
              </div>
            </div>
          </form>
        )}
      </header>

      {/* Main Content Workspace (Full-Screen Responsive + Mobile Bottom Tab Clearance) */}
      <div className="flex-1 w-full px-3 sm:px-6 pt-4 sm:py-6 pb-6">
        <main className="space-y-4 sm:space-y-6 min-w-0">
          {/* Mobile Quick View Switcher (non-sticky, 1-tap access to Diesel Ledger + Admin for Admin Only) */}
          <div
            className={`md:hidden grid ${
              isAdmin ? 'grid-cols-6' : 'grid-cols-5'
            } gap-1 p-1 bg-white border border-slate-200 rounded-xl shadow-xs`}
          >
            {(
              [
                { id: 'ledger', label: t.tabTrips, activeClass: 'bg-sky-600 text-white' },
                { id: 'diesel', label: t.tabDiesel, activeClass: 'bg-amber-600 text-white' },
                { id: 'mokhalpha', label: t.tabFines, activeClass: 'bg-rose-600 text-white' },
                { id: 'reports', label: t.tabReports, activeClass: 'bg-indigo-600 text-white' },
                { id: 'settings', label: t.tabSettings, activeClass: 'bg-emerald-600 text-white' },
                ...(isAdmin
                  ? [{ id: 'admin' as const, label: 'Admin', activeClass: 'bg-amber-500 text-slate-950' }]
                  : []),
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (tab.id === 'admin') setAdminTargetTab('overview');
                  setActiveView(tab.id);
                }}
                className={`px-1 py-2 text-[11px] font-bold rounded-lg transition-colors truncate cursor-pointer ${
                  activeView === tab.id
                    ? `${tab.activeClass} shadow-xs`
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Top Workspace Google AdSense Placement (hidden inside Admin Panel) */}
          {activeView !== 'admin' && !isInfoPageKind(activeView) && (
            <GoogleAdSlot
              placement="top"
              label="Google AdSense · Top Workspace Banner"
              siteConfig={siteConfig}
              isAdmin={isAdmin}
              onConfigureAds={() => {
                setAdminTargetTab('settings');
                setActiveView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {activeView === 'admin' && isAdmin && user ? (
            <AdminPanelView
              adminUid={user.uid}
              adminEmail={effectiveEmail}
              siteConfig={siteConfig}
              pageOverrides={pageOverrides}
              onlineUsers={onlineUsers}
              totalVisitors={visitorCount}
              initialTab={adminTargetTab}
              initialCmsPage={adminTargetCmsPage}
            />
          ) : isInfoPageKind(activeView) ? (
            <InfoPagesView
              page={activeView}
              isAuthenticated={true}
              isAdmin={isAdmin}
              siteConfig={siteConfig}
              pageOverrides={pageOverrides}
              defaultName={profile.driverName}
              defaultEmail={user?.email || ''}
              onNavigate={(view) => {
                setActiveView(view);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onSavePageContent={isAdmin ? handleSaveInfoPageInline : undefined}
              onResetPageContent={isAdmin ? handleResetInfoPageInline : undefined}
              onEditPageInAdmin={(pageKey) => {
                setAdminTargetCmsPage(pageKey);
                setAdminTargetTab('pages');
                setActiveView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onConfigureAds={
                isAdmin
                  ? () => {
                      setAdminTargetTab('settings');
                      setActiveView('admin');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  : undefined
              }
              onBack={() => setActiveView('ledger')}
            />
          ) : activeView === 'diesel' ? (
            <DieselLedgerView
              records={dieselLogs}
              loading={loadingDieselLogs}
              profile={profile}
              tripCount={trips.length}
              autoSettings={dieselAutoSettings}
              onUpdateAutoSettings={handleUpdateDieselAutoSettings}
              onSyncTripsToDiesel={handleSyncTripsToDiesel}
              onQuickReceive={handleQuickReceiveDiesel}
              onAddNew={handleOpenCreateDiesel}
              onEdit={handleOpenEditDiesel}
              onMarkFullReceived={handleMarkFullDieselReceived}
              onDelete={handleDeleteDiesel}
            />
          ) : activeView === 'reports' ? (
            <ReportsView
              trips={trips}
              profile={profile}
              fetchScanForTrip={fetchScanForTrip}
              onToggleHandover={handleToggleHandover}
              onBulkHandover={handleBulkHandover}
            />
          ) : activeView === 'settings' ? (
            <SettingsView
              profile={profile}
              user={user}
              defaultBannerSrc={HIGHWAY_BANNER_SRC}
              defaultScrollingTruckSrc={DEFAULT_SCROLLING_TRUCK_SRC}
              defaultAvatarSrc={DRIVER_AVATAR_SRC}
              authLoading={authLoading}
              authError={authError}
              biometricSupport={biometricSupport}
              enrolledPasskeys={enrolledPasskeys}
              biometricLockOnOpen={biometricLockOnOpen}
              biometricBusy={biometricBusy}
              biometricError={biometricError}
              onRegisterBiometric={handleRegisterBiometricInSettings}
              onRemoveBiometric={handleRemoveBiometricPasskey}
              onToggleBiometricLockOnOpen={handleToggleBiometricLockOnOpen}
              onLockAppNow={handleLockAppNow}
              onSaveProfile={handleSaveProfile}
              onSignInGoogle={handleSignInGoogle}
              onSwitchAccount={handleSwitchAccount}
              onSignOut={handleSignOut}
              isAdmin={isAdmin}
              onOpenAdminPanel={() => {
                setAdminTargetTab('overview');
                setActiveView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          ) : (
            <>
              {/* Workspace Heading & 3D Colorful Quick Export Strip */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
                <div className="min-w-0">
                  <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
                    {activeView === 'mokhalpha'
                      ? t.mokhalphaHeading
                      : t.tripsHeading}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    {activeView === 'mokhalpha'
                      ? t.mokhalphaSubheading
                      : t.tripsSubheading}
                  </p>
                </div>

                <div className="grid grid-cols-3 sm:flex sm:items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => void handleQuickExport('jpeg')}
                    className="inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-2 text-[11px] sm:text-xs font-semibold text-sky-900 bg-gradient-to-b from-white to-sky-50 border border-sky-200 border-b-2 border-b-sky-400 rounded-xl shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer min-w-0"
                  >
                    <FileImage className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span className="truncate">{t.exportJpeg}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleQuickExport('pdf')}
                    className="inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-2 text-[11px] sm:text-xs font-semibold text-indigo-900 bg-gradient-to-b from-white to-indigo-50 border border-indigo-200 border-b-2 border-b-indigo-400 rounded-xl shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer min-w-0"
                  >
                    <FileText className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span className="truncate">{t.exportPdf}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleQuickExport('share')}
                    className="inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-2 text-[11px] sm:text-xs font-semibold text-emerald-900 bg-gradient-to-b from-white to-emerald-50 border border-emerald-200 border-b-2 border-b-emerald-500 rounded-xl shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer min-w-0"
                  >
                    <Share2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">{t.share}</span>
                  </button>
                </div>
              </div>

              {quickExportMessage && (
                <p className="text-xs font-semibold text-emerald-700">{quickExportMessage}</p>
              )}

              {/* Colorful 3D 4-Card KPI Summary Strip */}
              <section
                aria-label="Financial summary"
                className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-4"
              >
                <div className="p-3 sm:p-5 rounded-2xl bg-gradient-to-br from-sky-50 via-white to-indigo-50/70 border border-sky-200 border-b-4 border-b-sky-500 shadow-[0_10px_22px_-8px_rgba(14,165,233,0.22)] hover:-translate-y-0.5 transition-transform min-w-0">
                  <span className="text-[10px] sm:text-xs font-bold text-sky-800 uppercase tracking-wide block leading-tight break-words">
                    {t.totalTripValue}
                  </span>
                  <span className="text-base sm:text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1 sm:mt-1.5 block truncate">
                    SAR {formatSAR(summary.totalTripAmount)}
                  </span>
                  <span className="text-[10px] sm:text-xs font-medium text-slate-600 mt-1 sm:mt-1.5 block leading-snug break-words">
                    {summary.totalTrips} {t.tripCountWord} · {summary.paidCount} {t.statusPaid} · {summary.unpaidCount} {t.statusUnpaid}
                  </span>
                </div>

                <div className="p-3 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-teal-50/70 border border-emerald-200 border-b-4 border-b-emerald-500 shadow-[0_10px_22px_-8px_rgba(16,185,129,0.22)] hover:-translate-y-0.5 transition-transform min-w-0">
                  <span className="text-[10px] sm:text-xs font-bold text-emerald-800 uppercase tracking-wide block leading-tight break-words">
                    {t.amountReceived}
                  </span>
                  <span className="text-base sm:text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1 sm:mt-1.5 block truncate">
                    SAR {formatSAR(summary.totalReceived)}
                  </span>
                  <span className="text-[10px] sm:text-xs font-medium text-slate-600 mt-1 sm:mt-1.5 block leading-snug break-words">
                    {t.paidTotalWord} SAR {formatSAR(summary.paidAmountTotal)}
                  </span>
                </div>

                <div className="p-3 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-50 via-white to-orange-50/70 border border-amber-200 border-b-4 border-b-amber-500 shadow-[0_10px_22px_-8px_rgba(245,158,11,0.22)] hover:-translate-y-0.5 transition-transform min-w-0">
                  <span className="text-[10px] sm:text-xs font-bold text-amber-800 uppercase tracking-wide block leading-tight break-words">
                    {t.remainingDept}
                  </span>
                  <span className="text-base sm:text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1 sm:mt-1.5 block truncate">
                    SAR {formatSAR(summary.totalRemaining)}
                  </span>
                  <span className="text-[10px] sm:text-xs font-medium text-slate-600 mt-1 sm:mt-1.5 block leading-snug break-words">
                    {t.pendingCollection}
                  </span>
                </div>

                <div className="p-3 sm:p-5 rounded-2xl bg-gradient-to-br from-rose-50 via-white to-red-50/70 border border-rose-200 border-b-4 border-b-rose-500 shadow-[0_10px_22px_-8px_rgba(244,63,94,0.2)] hover:-translate-y-0.5 transition-transform min-w-0">
                  <span className="text-[10px] sm:text-xs font-bold text-rose-800 uppercase tracking-wide block leading-tight break-words">
                    {t.mokhalphaFines}
                  </span>
                  <span className="text-base sm:text-2xl font-bold font-mono tabular-nums text-rose-700 mt-1 sm:mt-1.5 block truncate">
                    SAR {formatSAR(summary.totalMokhalpha)}
                  </span>
                  <span className="text-[10px] sm:text-xs font-medium text-slate-600 mt-1 sm:mt-1.5 block leading-snug break-words">
                    {t.loggedViolations}
                  </span>
                </div>
              </section>

              {/* Unified Trip + Diesel Accounting Quick Strip */}
              {activeView === 'ledger' && (isAdmin || siteConfig.enableDieselModule) && (
                <section
                  aria-label={t.dieselQuickCardTitle}
                  className="p-3 sm:p-4 rounded-2xl bg-gradient-to-r from-amber-50/85 via-white to-orange-50/50 border border-amber-200 border-b-4 border-b-amber-500 shadow-[0_8px_20px_-8px_rgba(245,158,11,0.22)] flex flex-col xl:flex-row xl:items-center justify-between gap-3"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 text-white border-b-2 border-amber-800 flex items-center justify-center shrink-0 shadow-xs">
                      <Fuel className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-extrabold text-slate-900">
                          {t.dieselQuickCardTitle}
                        </h2>
                        <span className="text-[11px] font-semibold text-amber-800">
                          · {dieselAutoSettings.enabled ? 'Auto-Sync ON' : 'Auto-Sync OFF'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 font-mono tabular-nums mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span>
                          {t.dieselTotalCardLabel}:{' '}
                          <strong className="text-slate-900">
                            SAR {formatSAR(dieselSummary.totalAmount)}
                          </strong>
                        </span>
                        <span>·</span>
                        <span>
                          {t.dieselReceivedCardLabel}:{' '}
                          <strong className="text-emerald-700">
                            SAR {formatSAR(dieselSummary.totalReceivedAmount)}
                          </strong>
                        </span>
                        <span>·</span>
                        <span>
                          {t.dieselRemainingCardLabel}:{' '}
                          <strong className="text-amber-700">
                            SAR {formatSAR(dieselSummary.totalRemainingAmount)}
                          </strong>
                        </span>
                        <span>·</span>
                        <span className="text-slate-600">
                          {dieselSummary.receivedLiters.toFixed(0)}/{dieselSummary.totalLiters.toFixed(0)} L
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleOpenCreateModal}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-gradient-to-b from-emerald-500 to-emerald-700 border-b-2 border-emerald-900 rounded-xl shadow-xs hover:brightness-105 transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t.scanAndLogTrip}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenCreateDiesel}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-900 bg-white border border-amber-300 border-b-2 rounded-xl hover:bg-amber-50 transition-colors cursor-pointer"
                    >
                      <Fuel className="w-3.5 h-3.5 text-amber-600" />
                      {t.addManualDieselBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveView('diesel')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-gradient-to-b from-amber-500 to-amber-700 border-b-2 border-amber-900 rounded-xl shadow-xs hover:brightness-105 transition-all cursor-pointer"
                    >
                      <span>{t.dieselOpenSectionBtn}</span>
                      <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </button>
                  </div>
                </section>
              )}

              {/* Mid-Ledger Google AdSense Banner (between KPIs and Trips Table) */}
              <GoogleAdSlot
                placement="ledger"
                label="Google AdSense · Trips & Diesel Ledger Banner"
                siteConfig={siteConfig}
                isAdmin={isAdmin}
                onConfigureAds={() => {
                  setAdminTargetTab('settings');
                  setActiveView('admin');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />

              {/* Filter & Search Toolbar */}
              <div className="flex flex-col gap-2.5 sm:gap-3">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 sm:gap-3">
                  <div className="relative flex-1 xl:max-w-sm">
                    <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.searchPlaceholder}
                      aria-label={t.searchPlaceholder}
                      className="w-full ps-10 pe-4 py-2 sm:py-2.5 text-xs sm:text-sm bg-white border border-slate-200 border-b-2 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
                    />
                  </div>

                  <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2 sm:gap-2.5">
                    {/* Local / International Route Scope Segmented Filter */}
                    <div
                      role="group"
                      aria-label={t.fieldTripScope}
                      className="w-full md:w-auto grid grid-cols-3 md:inline-flex items-center p-1 bg-slate-200/80 border border-slate-300/70 rounded-xl shadow-inner shrink-0"
                    >
                      {(['all', 'local', 'international'] as const).map((sc) => {
                        const count =
                          sc === 'all'
                            ? scopeCounts.all
                            : sc === 'local'
                            ? scopeCounts.local
                            : scopeCounts.international;
                        const label =
                          sc === 'all'
                            ? t.scopeAll
                            : sc === 'local'
                            ? t.scopeLocal
                            : t.scopeInternational;
                        return (
                          <button
                            key={sc}
                            type="button"
                            onClick={() => setScopeFilter(sc)}
                            className={`px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold rounded-lg transition-all cursor-pointer truncate whitespace-nowrap ${
                              scopeFilter === sc
                                ? sc === 'local'
                                  ? 'bg-gradient-to-b from-sky-500 to-sky-700 text-white shadow-sm'
                                  : sc === 'international'
                                  ? 'bg-gradient-to-b from-indigo-500 to-indigo-700 text-white shadow-sm'
                                  : 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {label} ({count})
                          </button>
                        );
                      })}
                    </div>

                    {/* Combined Trip + Diesel Status Filter */}
                    <div className="w-full md:w-auto grid grid-cols-3 sm:grid-cols-5 md:inline-flex items-center gap-0.5 p-1 bg-slate-200/80 border border-slate-300/70 rounded-xl shadow-inner overflow-x-auto">
                      {(
                        ['all', 'paid', 'unpaid', 'diesel_pending', 'diesel_settled'] as const
                      ).map((tab) => {
                        const label =
                          tab === 'all'
                            ? t.filterAll
                            : tab === 'paid'
                            ? t.filterPaid
                            : tab === 'unpaid'
                            ? t.filterUnpaid
                            : tab === 'diesel_pending'
                            ? t.filterDieselPending
                            : t.filterDieselSettled;
                        return (
                          <button
                            key={tab}
                            type="button"
                            onClick={() => setStatusFilter(tab)}
                            className={`px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold rounded-lg transition-all cursor-pointer truncate whitespace-nowrap ${
                              statusFilter === tab
                                ? tab === 'paid' || tab === 'diesel_settled'
                                  ? 'bg-gradient-to-b from-emerald-500 to-emerald-700 text-white shadow-sm'
                                  : tab === 'unpaid'
                                  ? 'bg-gradient-to-b from-rose-500 to-rose-700 text-white shadow-sm'
                                  : tab === 'diesel_pending'
                                  ? 'bg-gradient-to-b from-amber-500 to-amber-700 text-white shadow-sm'
                                  : 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Bulk Delivery Note Handover & Quick Select Bar */}
              {visibleTrips.length > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-2xl bg-white border border-slate-200 shadow-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleSelectAllVisible}
                      className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                    >
                      {allVisibleSelected ? t.bulkClearSelection : t.bulkSelectAll}
                    </button>
                    {visibleTrips.some((item) => !item.deliveryNoteHandedOver) && (
                      <button
                        type="button"
                        onClick={handleSelectPendingHandover}
                        className="px-2.5 py-1.5 text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-lg cursor-pointer"
                      >
                        {t.bulkSelectPending}
                      </button>
                    )}
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      {summary.handedOverCount} / {visibleTrips.length} {t.handedCountLabel}
                    </span>
                  </div>

                  {selectedVisibleIds.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 bg-emerald-50/90 border border-emerald-200 rounded-xl px-3 py-1.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                        <ClipboardCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                        {selectedVisibleIds.length} {t.selectedCountWord}
                      </span>
                      <input
                        type="date"
                        aria-label={t.handoverDateLabel}
                        value={bulkHandoverDate}
                        onChange={(e) => setBulkHandoverDate(e.target.value)}
                        className="px-2 py-1 text-xs font-mono bg-white border border-emerald-300 rounded-lg"
                      />
                      <button
                        type="button"
                        disabled={bulkHandoverBusy}
                        onClick={() => void handleCommitBulkHandover(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shadow-xs disabled:opacity-60 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{t.bulkHandoverBtn}</span>
                      </button>
                      <button
                        type="button"
                        disabled={bulkHandoverBusy}
                        onClick={() => void handleCommitBulkHandover(false)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg disabled:opacity-60 cursor-pointer"
                      >
                        {t.bulkClearHandoverBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedTripIds(new Set())}
                        className="px-2 py-1 text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        {t.bulkClearSelection}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* 3D Ledger Table / Loading / Empty State */}
              <div className="bg-white border border-slate-200 border-b-4 border-b-slate-300 rounded-2xl shadow-[0_12px_28px_-10px_rgba(15,23,42,0.14)] overflow-hidden">
                {loadingTrips && user ? (
                  <div className="p-6 space-y-3" aria-busy="true">
                    {[1, 2, 3, 4].map((row) => (
                      <div key={row} className="h-11 bg-slate-100 rounded-lg animate-pulse" />
                    ))}
                  </div>
                ) : visibleTrips.length === 0 ? (
                  <div className="py-16 px-6 text-center space-y-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-100 to-sky-100 border border-emerald-200 border-b-2 flex items-center justify-center mx-auto text-emerald-700 shadow-sm">
                      <Truck className="w-7 h-7" />
                    </div>
                    <div className="max-w-sm mx-auto space-y-1">
                      <h3 className="text-base font-bold text-slate-900">
                        {trips.length === 0
                          ? t.noTripsYet
                          : t.noMatchingRecords}
                      </h3>
                      <p className="text-sm text-slate-500">
                        {trips.length === 0
                          ? t.emptyTripsHint
                          : t.emptyFilterHint}
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Desktop Data Table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-start border-collapse">
                        <thead>
                          <tr className="bg-gradient-to-r from-slate-100 via-sky-50/50 to-emerald-50/50 border-b border-slate-200 text-xs font-bold text-slate-700">
                            <th className="py-3.5 px-3 w-10 text-center">
                              <input
                                type="checkbox"
                                checked={allVisibleSelected}
                                onChange={toggleSelectAllVisible}
                                aria-label={t.bulkSelectAll}
                                className="w-4 h-4 accent-emerald-700 rounded cursor-pointer"
                              />
                            </th>
                            <th className="py-3.5 px-4 text-start">{t.colDate}</th>
                            <th className="py-3.5 px-4 text-start">{t.colOffLoadingDate}</th>
                            <th className="py-3.5 px-4 text-start">{t.colDeliveryNo}</th>
                            <th className="py-3.5 px-4 text-start">{t.colRoute}</th>
                            <th className="py-3.5 px-4 text-start">{t.colScope}</th>
                            <th className="py-3.5 px-4 text-end">{t.colTripAmt}</th>
                            <th className="py-3.5 px-4 text-end">{t.colReceived}</th>
                            <th className="py-3.5 px-4 text-end">{t.colRemaining}</th>
                            <th className="py-3.5 px-4 text-start">{t.colMokhalpha}</th>
                            <th className="py-3.5 px-4 text-start">{t.colDieselHisab}</th>
                            <th className="py-3.5 px-4 text-center">{t.colHandover}</th>
                            <th className="py-3.5 px-4 text-start">{t.colCombinedStatus}</th>
                            <th className="py-3.5 px-4 text-start">{t.colAttachment}</th>
                            <th className="py-3.5 px-4 text-end">{t.colActions}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-sm">
                          {visibleTrips.map((trip) => {
                            const attachmentUrl = trip.localScanDataUrl || scanPreviewMap[trip.id];
                            const hasAttachment = Boolean(trip.hasScan || attachmentUrl);
                            const isSelected = selectedTripIds.has(trip.id);
                            const isHanded = Boolean(trip.deliveryNoteHandedOver);
                            const isHandoverBusy = handoverToggleBusyId === trip.id;
                            const dieselInfo = tripDieselSummaryMap.get(trip.id);
                            return (
                            <tr
                              key={trip.id}
                              onClick={() => void handleOpenInspector(trip)}
                              className={`hover:bg-sky-50/50 transition-colors cursor-pointer ${
                                isSelected ? 'bg-emerald-50/40' : ''
                              }`}
                            >
                              <td
                                className="py-3.5 px-3 text-center"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => toggleSelectTrip(trip.id)}
                                  aria-label={`Select delivery ${trip.deliveryNo}`}
                                  className="w-4 h-4 accent-emerald-700 rounded cursor-pointer"
                                />
                              </td>
                              <td className="py-3.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                                {trip.date}
                              </td>
                              <td className="py-3.5 px-4 font-mono text-xs text-sky-700 whitespace-nowrap">
                                {trip.offLoadingDate || '—'}
                              </td>
                              <td className="py-3.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                                {trip.deliveryNo}
                              </td>
                              <td className="py-3.5 px-4 text-slate-800 whitespace-nowrap">
                                <span className="inline-flex items-center gap-1.5 font-medium">
                                  <span>{trip.tripFrom}</span>
                                  <ArrowRight className="w-3.5 h-3.5 text-sky-500 rtl:rotate-180" />
                                  <span>{trip.tripTo}</span>
                                </span>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap text-xs font-semibold">
                                <span
                                  className={
                                    trip.tripScope === 'international'
                                      ? 'text-indigo-700'
                                      : 'text-sky-700'
                                  }
                                >
                                  {trip.tripScope === 'international'
                                    ? t.scopeInternational
                                    : t.scopeLocal}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-end font-mono tabular-nums text-slate-900 whitespace-nowrap">
                                {formatSAR(trip.tripAmount)}
                              </td>
                              <td className="py-3.5 px-4 text-end font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
                                {formatSAR(trip.amountReceived)}
                              </td>
                              <td
                                className={`py-3.5 px-4 text-end font-mono tabular-nums font-semibold whitespace-nowrap ${
                                  trip.remainingAmount > 0 ? 'text-amber-700' : 'text-slate-400'
                                }`}
                              >
                                {formatSAR(trip.remainingAmount)}
                              </td>
                              <td className="py-3.5 px-4 max-w-[180px]">
                                {trip.mokhalphaAmount > 0 || trip.mokhalphaDetails ? (
                                  <div className="text-xs text-rose-700 truncate">
                                    <span className="font-mono font-semibold">
                                      SAR {formatSAR(trip.mokhalphaAmount)}
                                    </span>
                                    {trip.mokhalphaDetails && (
                                      <span className="text-slate-600">
                                        {' · '}
                                        {trip.mokhalphaDetails}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-xs text-slate-400">—</span>
                                )}
                              </td>
                              <td
                                className="py-3 px-4 whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {dieselInfo && dieselInfo.count > 0 ? (
                                  <div className="space-y-0.5 text-xs">
                                    <div className="flex items-center gap-1.5 font-mono tabular-nums font-semibold text-slate-900">
                                      <Fuel className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                      <span>SAR {formatSAR(dieselInfo.totalAmount)}</span>
                                      {dieselInfo.totalLiters > 0 && (
                                        <span className="text-[11px] font-medium text-slate-500">
                                          ({dieselInfo.totalLiters.toFixed(0)} L)
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] font-mono tabular-nums">
                                      <span className="text-emerald-700 font-semibold">
                                        {t.receivedShort}: {formatSAR(dieselInfo.receivedAmount)}
                                      </span>
                                      <span className="text-slate-400"> · </span>
                                      <span
                                        className={
                                          dieselInfo.remainingAmount > 0
                                            ? 'text-amber-700 font-bold'
                                            : 'text-slate-400'
                                        }
                                      >
                                        {t.remainingShort}: {formatSAR(dieselInfo.remainingAmount)}
                                      </span>
                                    </div>
                                    {dieselInfo.status === 'pending' && dieselInfo.primary && (
                                      <button
                                        type="button"
                                        onClick={() => void handleMarkFullDieselReceived(dieselInfo.primary!)}
                                        className="mt-0.5 inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold text-amber-900 bg-amber-100 border border-amber-300 rounded-md hover:bg-amber-200 transition-colors cursor-pointer"
                                      >
                                        <CheckCircle2 className="w-3 h-3 text-amber-700" />
                                        <span>{t.settleDieselQuickBtn}</span>
                                      </button>
                                    )}
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingDiesel(null);
                                      setPrefillDieselTrip(trip);
                                      setDieselModalOpen(true);
                                    }}
                                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 transition-colors cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3 text-amber-700" />
                                    <span>{t.addDieselForTripBtn}</span>
                                  </button>
                                )}
                              </td>
                              <td
                                className="py-3.5 px-4 text-center whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  disabled={isHandoverBusy}
                                  onClick={() => void handleToggleHandover(trip, !isHanded)}
                                  title={t.markHandoverLabel}
                                  aria-pressed={isHanded}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold transition-all cursor-pointer disabled:opacity-60 ${
                                    isHanded
                                      ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs hover:bg-emerald-700'
                                      : 'bg-white border-slate-300 text-slate-600 hover:border-emerald-500 hover:text-emerald-700 hover:bg-emerald-50'
                                  }`}
                                >
                                  <Check
                                    className={`w-3.5 h-3.5 ${
                                      isHanded ? 'text-white stroke-[3]' : 'text-slate-400'
                                    }`}
                                  />
                                  <span>{isHanded ? t.handoverDone : t.handoverPending}</span>
                                </button>
                                {isHanded && trip.handoverDate && (
                                  <span className="block text-[10px] font-mono text-emerald-700 mt-0.5">
                                    {trip.handoverDate}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-1.5 text-xs">
                                    <span className="text-[11px] font-semibold text-slate-500">
                                      {t.tripLabelShort}:
                                    </span>
                                    <span
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold ${
                                        trip.paymentStatus === 'paid'
                                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                          : 'bg-rose-50 border-rose-200 text-rose-800'
                                      }`}
                                    >
                                      {trip.paymentStatus === 'paid' ? (
                                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                      ) : (
                                        <AlertCircle className="w-3 h-3 text-rose-600" />
                                      )}
                                      {trip.paymentStatus === 'paid' ? t.statusPaid : t.statusUnpaid}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[11px]">
                                    <span className="font-semibold text-slate-500">
                                      {t.dieselLabelShort}:
                                    </span>
                                    {dieselInfo?.status === 'settled' ? (
                                      <span className="font-bold text-emerald-700">
                                        {t.dieselStatusSettled}
                                      </span>
                                    ) : dieselInfo?.status === 'pending' ? (
                                      <span className="font-bold text-amber-700 font-mono tabular-nums">
                                        {t.dieselStatusPending} (SAR {formatSAR(dieselInfo.remainingAmount)})
                                      </span>
                                    ) : (
                                      <span className="font-medium text-slate-400">
                                        {t.dieselNotAdded}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td
                                className="py-2.5 px-4 whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {hasAttachment ? (
                                  <button
                                    type="button"
                                    onClick={() => void handleOpenInspector(trip)}
                                    title={t.tapToViewAttachment}
                                    className="inline-flex items-center gap-2 px-2 py-1 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 transition-colors cursor-pointer group"
                                  >
                                    <div className="w-7 h-9 rounded border border-slate-300 bg-white overflow-hidden shrink-0 shadow-xs flex items-center justify-center">
                                      {attachmentUrl ? (
                                        <AttachmentPreview
                                          src={attachmentUrl}
                                          alt={`Attachment ${trip.deliveryNo}`}
                                          compact
                                        />
                                      ) : (
                                        <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                                      )}
                                    </div>
                                    <span className="text-[11px] font-semibold text-slate-700 group-hover:text-emerald-800">
                                      {attachmentUrl
                                        ? isPdfDataUrl(attachmentUrl)
                                          ? t.attachmentPdf
                                          : t.attachmentScan
                                        : t.attachmentLoading}
                                    </span>
                                  </button>
                                ) : (
                                  <span className="text-xs text-slate-400">—</span>
                                )}
                              </td>
                              <td
                                className="py-3.5 px-4 text-end whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => void handleOpenEditModal(trip)}
                                    title={t.editTripBtn}
                                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 cursor-pointer"
                                  >
                                    <Pencil className="w-3 h-3" />
                                    <span>{t.editTripBtn}</span>
                                  </button>
                                  {hasAttachment && (
                                    <button
                                      type="button"
                                      onClick={() => void handleOpenInspector(trip)}
                                      className="px-2 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 cursor-pointer"
                                    >
                                      {t.btnScan}
                                    </button>
                                  )}
                                  {trip.paymentStatus === 'unpaid' && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleRecordPayment(trip, trip.tripAmount, true)
                                      }
                                      className="px-2 py-1 text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 cursor-pointer"
                                    >
                                      {t.btnMarkPaid}
                                    </button>
                                  )}
                                  {confirmDeleteTripId === trip.id ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setConfirmDeleteTripId(null);
                                          void handleDeleteTrip(trip.id);
                                        }}
                                        className="px-2 py-1 text-[11px] font-bold text-white bg-rose-600 rounded-lg hover:bg-rose-700 cursor-pointer"
                                      >
                                        {t.confirmDeleteBtn}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteTripId(null)}
                                        className="px-1.5 py-1 text-[11px] font-semibold text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
                                      >
                                        {t.btnCancel}
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteTripId(trip.id)}
                                      title={t.deleteBtn}
                                      aria-label={t.deleteBtn}
                                      className="p-1.5 text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Colorful 3D Touch Card List */}
                    <div className="md:hidden p-2.5 space-y-2.5 bg-slate-50/70">
                      {visibleTrips.map((trip) => {
                        const attachmentUrl = trip.localScanDataUrl || scanPreviewMap[trip.id];
                        const hasAttachment = Boolean(trip.hasScan || attachmentUrl);
                        const isSelected = selectedTripIds.has(trip.id);
                        const isHanded = Boolean(trip.deliveryNoteHandedOver);
                        const isHandoverBusy = handoverToggleBusyId === trip.id;
                        const dieselInfo = tripDieselSummaryMap.get(trip.id);
                        return (
                        <div
                          key={trip.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => void handleOpenInspector(trip)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              void handleOpenInspector(trip);
                            }
                          }}
                          className={`w-full text-start p-3 border border-b-4 rounded-2xl shadow-[0_6px_16px_-6px_rgba(15,23,42,0.14)] space-y-2 hover:bg-sky-50/40 active:translate-y-0.5 transition-all cursor-pointer overflow-hidden ${
                            isSelected
                              ? 'bg-emerald-50/60 border-emerald-400 border-b-emerald-600'
                              : 'bg-white border-slate-200 border-b-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 min-w-0">
                            <div
                              className="flex items-center gap-2 min-w-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSelectTrip(trip.id)}
                                aria-label={`Select delivery ${trip.deliveryNo}`}
                                className="w-4 h-4 accent-emerald-700 rounded cursor-pointer shrink-0"
                              />
                              <span
                                onClick={() => void handleOpenInspector(trip)}
                                className="text-[11px] font-mono font-medium text-slate-600 truncate min-w-0"
                              >
                                #{trip.deliveryNo} ·{' '}
                                <span
                                  className={
                                    trip.tripScope === 'international'
                                      ? 'text-indigo-700 font-semibold'
                                      : 'text-sky-700 font-semibold'
                                  }
                                >
                                  {trip.tripScope === 'international'
                                    ? t.scopeInternational
                                    : t.scopeLocal}
                                </span>{' '}
                                · {trip.date}
                                {trip.offLoadingDate ? ` → ${trip.offLoadingDate}` : ''}
                              </span>
                            </div>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-b-2 text-[11px] font-bold shrink-0 ${
                                trip.paymentStatus === 'paid'
                                  ? 'bg-emerald-50 border-emerald-200 border-b-emerald-400 text-emerald-800'
                                  : 'bg-rose-50 border-rose-200 border-b-rose-400 text-rose-800'
                              }`}
                            >
                              {trip.paymentStatus === 'paid' ? t.statusPaid : t.statusUnpaid}
                            </span>
                          </div>
                          <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5 flex-wrap min-w-0">
                            <span className="break-words">{trip.tripFrom}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-sky-500 shrink-0 rtl:rotate-180" />
                            <span className="break-words">{trip.tripTo}</span>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <span className="text-slate-500 font-mono">
                              {t.colDate}: <strong className="text-slate-700">{trip.date}</strong>
                              {trip.offLoadingDate ? (
                                <>
                                  {' · '}
                                  {t.colOffLoadingDate}:{' '}
                                  <strong className="text-sky-700">{trip.offLoadingDate}</strong>
                                </>
                              ) : null}
                            </span>
                            <button
                              type="button"
                              disabled={isHandoverBusy}
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleToggleHandover(trip, !isHanded);
                              }}
                              aria-pressed={isHanded}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                                isHanded
                                  ? 'bg-emerald-600 border-emerald-700 text-white'
                                  : 'bg-slate-50 border-slate-300 text-slate-700'
                              }`}
                            >
                              <Check className={`w-3 h-3 ${isHanded ? 'text-white stroke-[3]' : 'text-slate-400'}`} />
                              <span>
                                {isHanded ? t.dnHandoverShort : t.handoverPending}
                                {isHanded && trip.handoverDate ? ` (${trip.handoverDate})` : ''}
                              </span>
                            </button>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5 text-[11px] pt-0.5">
                            <div className="p-1.5 rounded-xl bg-slate-50 border border-slate-200/80 min-w-0">
                              <span className="text-[10px] text-slate-500 block truncate">{t.tripAmtShort}</span>
                              <span className="font-mono font-semibold text-slate-900 block truncate">
                                {formatSAR(trip.tripAmount)}
                              </span>
                            </div>
                            <div className="p-1.5 rounded-xl bg-emerald-50/60 border border-emerald-200/70 min-w-0">
                              <span className="text-[10px] text-emerald-700 block truncate">{t.receivedShort}</span>
                              <span className="font-mono font-semibold text-emerald-700 block truncate">
                                {formatSAR(trip.amountReceived)}
                              </span>
                            </div>
                            <div className="p-1.5 rounded-xl bg-amber-50/70 border border-amber-200/70 min-w-0">
                              <span className="text-[10px] text-amber-700 block truncate">{t.remainingShort}</span>
                              <span className="font-mono font-bold text-amber-700 block truncate">
                                {formatSAR(trip.remainingAmount)}
                              </span>
                            </div>
                          </div>

                          {/* Unified Mobile Diesel Hisab & Status Strip */}
                          <div
                            className="p-2 rounded-xl bg-amber-50/65 border border-amber-200/80 space-y-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="inline-flex items-center gap-1 font-bold text-slate-800 truncate">
                                <Fuel className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                <span>{t.colDieselHisab}</span>
                              </span>
                              {dieselInfo && dieselInfo.count > 0 ? (
                                <span
                                  className={`font-bold shrink-0 ${
                                    dieselInfo.status === 'settled'
                                      ? 'text-emerald-700'
                                      : 'text-amber-700'
                                  }`}
                                >
                                  {dieselInfo.status === 'settled'
                                    ? t.dieselStatusSettled
                                    : t.dieselStatusPending}
                                </span>
                              ) : (
                                <span className="text-slate-500 font-medium shrink-0">
                                  {t.dieselNotAdded}
                                </span>
                              )}
                            </div>

                            {dieselInfo && dieselInfo.count > 0 ? (
                              <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                                <div className="text-slate-700 truncate">
                                  <span>SAR {formatSAR(dieselInfo.totalAmount)}</span>
                                  {dieselInfo.totalLiters > 0 && (
                                    <span className="text-slate-500">
                                      {' '}
                                      ({dieselInfo.totalLiters.toFixed(0)} L)
                                    </span>
                                  )}
                                  <span> · </span>
                                  <span className="text-emerald-700">
                                    {t.receivedShort} {formatSAR(dieselInfo.receivedAmount)}
                                  </span>
                                  <span> · </span>
                                  <span
                                    className={
                                      dieselInfo.remainingAmount > 0
                                        ? 'text-amber-700 font-bold'
                                        : 'text-slate-500'
                                    }
                                  >
                                    {t.remainingShort} {formatSAR(dieselInfo.remainingAmount)}
                                  </span>
                                </div>
                                {dieselInfo.status === 'pending' && dieselInfo.primary && (
                                  <button
                                    type="button"
                                    onClick={() => void handleMarkFullDieselReceived(dieselInfo.primary!)}
                                    className="px-2 py-0.5 text-[10px] font-bold text-amber-950 bg-amber-200/80 border border-amber-300 rounded-md shrink-0 cursor-pointer"
                                  >
                                    {t.settleDieselQuickBtn}
                                  </button>
                                )}
                              </div>
                            ) : (
                              <div className="flex items-center justify-end">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingDiesel(null);
                                    setPrefillDieselTrip(trip);
                                    setDieselModalOpen(true);
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold text-amber-900 bg-white border border-amber-300 rounded-md cursor-pointer"
                                >
                                  <Plus className="w-3 h-3 text-amber-700" />
                                  <span>{t.addDieselForTripBtn}</span>
                                </button>
                              </div>
                            )}
                          </div>

                          {(trip.mokhalphaAmount > 0 || trip.mokhalphaDetails) && (
                            <p className="text-[11px] font-medium text-rose-700 truncate">
                              {t.colMokhalpha}: SAR {formatSAR(trip.mokhalphaAmount)}
                              {trip.mokhalphaDetails ? ` · ${trip.mokhalphaDetails}` : ''}
                            </p>
                          )}
                          {hasAttachment && (
                            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-200/90 min-w-0">
                              <div className="w-9 h-11 rounded-md border border-slate-300 bg-white overflow-hidden shrink-0 shadow-xs flex items-center justify-center">
                                {attachmentUrl ? (
                                  <AttachmentPreview
                                    src={attachmentUrl}
                                    alt={`Attachment ${trip.deliveryNo}`}
                                    compact
                                  />
                                ) : (
                                  <Paperclip className="w-4 h-4 text-slate-400" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-bold text-slate-800 truncate">
                                  {attachmentUrl
                                    ? isPdfDataUrl(attachmentUrl)
                                      ? t.attachmentPdf
                                      : t.attachmentScan
                                    : t.attachmentLoading}
                                </p>
                                <p className="text-[10px] text-emerald-700 font-medium truncate">
                                  {t.tapToViewAttachment}
                                </p>
                              </div>
                              <span className="px-2 py-1 text-[10px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg shrink-0">
                                {t.btnScan}
                              </span>
                            </div>
                          )}

                          {/* Direct Mobile Edit, Mark Paid & Delete Controls */}
                          <div
                            className="flex flex-wrap items-center justify-end gap-1.5 pt-1 border-t border-slate-100"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => void handleOpenEditModal(trip)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>{t.editTripBtn}</span>
                            </button>
                            {trip.paymentStatus === 'unpaid' && (
                              <button
                                type="button"
                                onClick={() => void handleRecordPayment(trip, trip.tripAmount, true)}
                                className="px-2.5 py-1 text-[11px] font-bold text-sky-800 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 cursor-pointer"
                              >
                                {t.btnMarkPaid}
                              </button>
                            )}
                            {confirmDeleteTripId === trip.id ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfirmDeleteTripId(null);
                                    void handleDeleteTrip(trip.id);
                                  }}
                                  className="px-2.5 py-1 text-[11px] font-bold text-white bg-rose-600 rounded-lg hover:bg-rose-700 cursor-pointer"
                                >
                                  {t.confirmDeleteBtn}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteTripId(null)}
                                  className="px-2 py-1 text-[11px] font-semibold text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
                                >
                                  {t.btnCancel}
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteTripId(trip.id)}
                                aria-label={t.deleteBtn}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>{t.deleteBtn}</span>
                              </button>
                            )}
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </main>
      </div>

      {activeView !== 'admin' && (
        <div
          className={`w-full px-3 sm:px-6 pb-4 ${
            !siteConfig.showFooter && !isAdmin ? 'mb-14 md:mb-0' : ''
          }`}
        >
          <GoogleAdSlot
            placement="footer"
            label="Google AdSense · Above-Footer Leaderboard"
            siteConfig={siteConfig}
            isAdmin={isAdmin}
            onConfigureAds={() => {
              setAdminTargetTab('settings');
              setActiveView('admin');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      )}

      <SiteFooter
        currentPage={activeView}
        siteConfig={siteConfig}
        isAdmin={isAdmin}
        visitorCount={visitorCount}
        onlineUsersCount={isAdmin ? onlineUsers.length : undefined}
        onOpenAdminPanel={
          isAdmin
            ? () => {
                setAdminTargetTab('overview');
                setActiveView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            : undefined
        }
        onSaveFooterConfig={isAdmin ? handleSaveSiteConfigPartial : undefined}
        onNavigate={(page) => {
          setActiveView(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onGoHome={() => {
          setActiveView('ledger');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className="mb-14 md:mb-0"
      />

      {/* Modals & Drawers */}
      <DocumentScannerModal
        isOpen={scannerOpen}
        editingTrip={editingTrip}
        initialScanDataUrl={editingScanUrl}
        dieselAutoSettings={dieselAutoSettings}
        linkedDieselRecord={
          editingTrip ? tripDieselSummaryMap.get(editingTrip.id)?.primary ?? null : null
        }
        onClose={() => {
          setScannerOpen(false);
          setEditingTrip(null);
          setEditingScanUrl(null);
        }}
        onSave={handleSaveTrip}
        onReopenPaidTrip={handleReopenPaidTrip}
      />

      <TripDetailDrawer
        trip={selectedTrip}
        scanDataUrl={selectedScanUrl}
        loadingScan={loadingSelectedScan}
        linkedDiesel={
          selectedTrip ? tripDieselSummaryMap.get(selectedTrip.id)?.primary ?? null : null
        }
        onClose={() => setSelectedTrip(null)}
        onEdit={(trip) => void handleOpenEditModal(trip)}
        onDelete={handleDeleteTrip}
        onRecordPayment={handleRecordPayment}
        onToggleHandover={handleToggleHandover}
        onQuickReceiveDiesel={handleQuickReceiveDiesel}
        onMarkFullDieselSettled={handleMarkFullDieselReceived}
        onReopenDiesel={handleReopenDiesel}
        onAddDieselForTrip={(trip) => {
          setEditingDiesel(null);
          setPrefillDieselTrip(trip);
          setDieselModalOpen(true);
        }}
        onEditDiesel={(entry) => {
          setPrefillDieselTrip(null);
          setEditingDiesel(entry);
          setDieselModalOpen(true);
        }}
      />

      <ProfileModal
        isOpen={profileModalOpen}
        profile={profile}
        onClose={() => setProfileModalOpen(false)}
        onSave={handleSaveProfile}
      />

      <DieselModal
        isOpen={dieselModalOpen}
        editingEntry={editingDiesel}
        prefillTrip={prefillDieselTrip}
        trips={trips}
        onClose={() => {
          setDieselModalOpen(false);
          setEditingDiesel(null);
          setPrefillDieselTrip(null);
        }}
        onSave={handleSaveDiesel}
        onReopenEntry={handleReopenDiesel}
      />

      {/* Native Mobile App Bottom Navigation Tab Bar */}
      <nav
        aria-label="Mobile app navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-8px_24px_-8px_rgba(15,23,42,0.18)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 items-end px-1.5 pt-1.5 pb-1.5">
          <button
            type="button"
            onClick={() => setActiveView('ledger')}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-colors cursor-pointer min-w-0 ${
              activeView === 'ledger'
                ? 'text-sky-700 font-bold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <ClipboardList className="w-5 h-5 shrink-0" />
            <span className="text-[10px] leading-tight truncate max-w-full px-0.5">{t.tabTrips}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('diesel')}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-colors cursor-pointer min-w-0 ${
              activeView === 'diesel'
                ? 'text-amber-700 font-bold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Fuel className="w-5 h-5 shrink-0" />
            <span className="text-[10px] leading-tight truncate max-w-full px-0.5">{t.tabDiesel}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="flex flex-col items-center justify-center -mt-4 cursor-pointer min-w-0"
          >
            <span className="w-12 h-12 rounded-2xl bg-gradient-to-b from-emerald-400 via-emerald-500 to-emerald-700 text-white border-2 border-white border-b-4 border-b-emerald-900 shadow-[0_6px_16px_rgba(16,185,129,0.45)] flex items-center justify-center active:translate-y-0.5 transition-transform">
              <Camera className="w-5 h-5" />
            </span>
            <span className="text-[10px] font-bold text-emerald-800 mt-0.5 truncate max-w-full">
              {t.tabScan}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('reports')}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-colors cursor-pointer min-w-0 ${
              activeView === 'reports'
                ? 'text-indigo-700 font-bold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <BarChart3 className="w-5 h-5 shrink-0" />
            <span className="text-[10px] leading-tight truncate max-w-full px-0.5">{t.tabReports}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('settings')}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-colors cursor-pointer min-w-0 ${
              activeView === 'settings'
                ? 'text-emerald-700 font-bold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Settings className="w-5 h-5 shrink-0" />
            <span className="text-[10px] leading-tight truncate max-w-full px-0.5">{t.tabSettings}</span>
          </button>
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
