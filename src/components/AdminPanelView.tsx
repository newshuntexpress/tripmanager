import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  AlertTriangle,
  Check,
  Database,
  Eye,
  FileEdit,
  Fuel,
  Globe,
  LayoutDashboard,
  Lock,
  Megaphone,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings2,
  Shield,
  Trash2,
  Truck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  ActiveSessionRecord,
  AdminUserRecord,
  DieselPaymentMethod,
  DieselRecord,
  DieselStatus,
  DriverProfile,
  InfoPageKey,
  PaymentStatus,
  SAUDI_HUBS,
  SiteConfig,
  SitePageContent,
  TripRecord,
  TripScope,
  TripScopeFilter,
  VALIDATION_BOUNDS,
  formatSAR,
  getTodayDateString,
  sanitizeId,
} from '../types';
import {
  ALL_INFO_PAGE_KEYS,
  DEFAULT_SITE_CONFIG,
  getEffectivePageDraft,
  normalizeSiteConfig,
  sanitizeSitePagePayload,
} from '../utils/siteConfig';

type AdminTab = 'overview' | 'drivers' | 'trips' | 'diesel' | 'pages' | 'settings';

interface AdminPanelViewProps {
  adminUid: string;
  adminEmail: string;
  siteConfig: SiteConfig;
  pageOverrides: Partial<Record<InfoPageKey, SitePageContent>>;
  onlineUsers?: ActiveSessionRecord[];
  totalVisitors?: number | null;
  initialTab?: AdminTab;
  initialCmsPage?: InfoPageKey;
}

interface ConfirmDeleteState {
  kind: 'profile' | 'trip' | 'diesel' | 'admin' | 'page';
  title: string;
  detail: string;
  onConfirm: () => Promise<void>;
}

const PAGE_LABELS: Record<InfoPageKey, string> = {
  about: 'About Us',
  contact: 'Contact Us',
  privacy: 'Privacy Policy',
  disclaimer: 'Disclaimer',
  terms: 'Terms & Conditions',
  sitemap: 'Sitemap',
};

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  adminUid,
  adminEmail,
  siteConfig,
  pageOverrides,
  onlineUsers = [],
  totalVisitors = null,
  initialTab = 'overview',
  initialCmsPage = 'about',
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [allDrivers, setAllDrivers] = useState<DriverProfile[]>([]);
  const [allTrips, setAllTrips] = useState<TripRecord[]>([]);
  const [allDieselLogs, setAllDieselLogs] = useState<DieselRecord[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [statusBanner, setStatusBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Filters
  const [driverFilterUid, setDriverFilterUid] = useState<string>('all');
  const [driverSearch, setDriverSearch] = useState('');
  const [tripSearch, setTripSearch] = useState('');
  const [tripStatusFilter, setTripStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [tripScopeFilter, setTripScopeFilter] = useState<TripScopeFilter>('all');
  const [dieselSearch, setDieselSearch] = useState('');
  const [dieselStatusFilter, setDieselStatusFilter] = useState<'all' | DieselStatus>('all');

  // Config draft
  const [configDraft, setConfigDraft] = useState<SiteConfig>(siteConfig);
  const [savingConfig, setSavingConfig] = useState(false);

  // CMS Page editor
  const [selectedCmsPage, setSelectedCmsPage] = useState<InfoPageKey>(initialCmsPage);
  const [pageDraft, setPageDraft] = useState<SitePageContent>(() => ({
    id: initialCmsPage,
    title: PAGE_LABELS[initialCmsPage],
    subtitle: '',
    badgeText: '',
    bodyText: '',
    isHidden: false,
    updatedBy: adminUid,
  }));
  const [savingPage, setSavingPage] = useState(false);

  // Modals for Driver / Trip / Diesel / Scan / Confirm Delete
  const [editingDriver, setEditingDriver] = useState<DriverProfile | null>(null);
  const [driverDraft, setDriverDraft] = useState({
    driverName: '',
    truckPlate: '',
    transportCompany: '',
    phone: '',
    fleetTitle: '',
  });
  const [savingDriver, setSavingDriver] = useState(false);

  const [tripModalState, setTripModalState] = useState<{
    mode: 'create' | 'edit';
    ownerId: string;
    tripId?: string;
    createdAtRaw?: unknown;
    hasScan: boolean;
    date: string;
    offLoadingDate: string;
    deliveryNo: string;
    tripFrom: string;
    tripTo: string;
    tripScope: TripScope;
    tripAmount: string;
    amountReceived: string;
    mokhalphaDetails: string;
    mokhalphaAmount: string;
    paymentStatus: PaymentStatus;
    deliveryNoteHandedOver: boolean;
    handoverDate: string;
    notes: string;
  } | null>(null);
  const [savingTrip, setSavingTrip] = useState(false);

  const [dieselModalState, setDieselModalState] = useState<{
    mode: 'create' | 'edit';
    ownerId: string;
    dieselId?: string;
    date: string;
    stationOrRoute: string;
    deliveryNo: string;
    paymentMethod: DieselPaymentMethod;
    totalAmount: string;
    receivedAmount: string;
    totalLiters: string;
    receivedLiters: string;
    odometerKm: string;
    status: DieselStatus;
    notes: string;
    entrySource?: 'auto' | 'manual';
    linkedTripId?: string;
  } | null>(null);
  const [savingDiesel, setSavingDiesel] = useState(false);

  const [scanViewer, setScanViewer] = useState<{ deliveryNo: string; dataUrl: string; mimeType: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ConfirmDeleteState | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  // Add Admin form
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [savingAdmin, setSavingAdmin] = useState(false);

  useEffect(() => {
    setConfigDraft(siteConfig);
  }, [siteConfig]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setSelectedCmsPage(initialCmsPage);
  }, [initialCmsPage]);

  useEffect(() => {
    setPageDraft(
      getEffectivePageDraft(
        selectedCmsPage,
        pageOverrides[selectedCmsPage],
        configDraft.hiddenFooterPages.includes(selectedCmsPage),
        adminUid
      )
    );
  }, [selectedCmsPage, pageOverrides, adminUid, configDraft.hiddenFooterPages]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setStatusBanner({ type, text });
    window.setTimeout(() => {
      setStatusBanner((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  // Live collectionGroup listeners across the entire platform (Admin-only)
  useEffect(() => {
    setLoadingData(true);
    let profilesReady = false;
    let tripsReady = false;
    let dieselReady = false;
    const markReady = () => {
      if (profilesReady && tripsReady && dieselReady) {
        setLoadingData(false);
      }
    };

    const unsubProfiles = onSnapshot(
      collectionGroup(db, 'profile'),
      (snap) => {
        const list: DriverProfile[] = [];
        snap.forEach((d) => {
          const data = d.data() as Partial<DriverProfile>;
          const uid = data.uid || d.ref.parent.parent?.id || '';
          if (uid) {
            list.push({
              uid,
              driverName: data.driverName || 'Driver',
              truckPlate: data.truckPlate || '',
              transportCompany: data.transportCompany || '',
              phone: data.phone || '',
              fleetTitle: data.fleetTitle || '',
              bannerImageUrl: data.bannerImageUrl || '',
              avatarImageUrl: data.avatarImageUrl || '',
              scrollingTruckImageUrl: data.scrollingTruckImageUrl || '',
            });
          }
        });
        list.sort((a, b) => a.driverName.localeCompare(b.driverName));
        setAllDrivers(list);
        profilesReady = true;
        markReady();
      },
      (err) => {
        profilesReady = true;
        markReady();
        handleFirestoreError(err, OperationType.LIST, 'collectionGroup/profile');
      }
    );

    const unsubTrips = onSnapshot(
      collectionGroup(db, 'trips'),
      (snap) => {
        const list: TripRecord[] = [];
        snap.forEach((d) => {
          const data = d.data() as Record<string, unknown>;
          const createdTs = data.createdAt as Timestamp | undefined;
          const updatedTs = data.updatedAt as Timestamp | undefined;
          list.push({
            id: String(data.id ?? d.id),
            ownerId: String(data.ownerId ?? d.ref.parent.parent?.id ?? ''),
            date: String(data.date ?? ''),
            offLoadingDate: String(data.offLoadingDate ?? ''),
            deliveryNo: String(data.deliveryNo ?? ''),
            tripFrom: String(data.tripFrom ?? ''),
            tripTo: String(data.tripTo ?? ''),
            tripScope: data.tripScope === 'international' ? 'international' : 'local',
            tripAmount: Number(data.tripAmount ?? 0),
            amountReceived: Number(data.amountReceived ?? 0),
            remainingAmount: Number(data.remainingAmount ?? 0),
            mokhalphaDetails: String(data.mokhalphaDetails ?? ''),
            mokhalphaAmount: Number(data.mokhalphaAmount ?? 0),
            paymentStatus: data.paymentStatus === 'paid' ? 'paid' : 'unpaid',
            deliveryNoteHandedOver: Boolean(data.deliveryNoteHandedOver),
            handoverDate: String(data.handoverDate ?? ''),
            notes: String(data.notes ?? ''),
            hasScan: Boolean(data.hasScan),
            createdAtMs: createdTs?.toMillis?.() ?? 0,
            updatedAtMs: updatedTs?.toMillis?.() ?? 0,
          });
        });
        list.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
        setAllTrips(list);
        tripsReady = true;
        markReady();
      },
      (err) => {
        tripsReady = true;
        markReady();
        handleFirestoreError(err, OperationType.LIST, 'collectionGroup/trips');
      }
    );

    const unsubDiesel = onSnapshot(
      collectionGroup(db, 'dieselLogs'),
      (snap) => {
        const list: DieselRecord[] = [];
        snap.forEach((d) => {
          const data = d.data() as Record<string, unknown>;
          const createdTs = data.createdAt as Timestamp | undefined;
          const updatedTs = data.updatedAt as Timestamp | undefined;
          list.push({
            id: String(data.id ?? d.id),
            ownerId: String(data.ownerId ?? d.ref.parent.parent?.id ?? ''),
            date: String(data.date ?? ''),
            stationOrRoute: String(data.stationOrRoute ?? ''),
            deliveryNo: String(data.deliveryNo ?? ''),
            paymentMethod: (data.paymentMethod as DieselPaymentMethod) ?? 'company_pump',
            totalAmount: Number(data.totalAmount ?? 0),
            receivedAmount: Number(data.receivedAmount ?? 0),
            remainingAmount: Number(data.remainingAmount ?? 0),
            totalLiters: Number(data.totalLiters ?? 0),
            receivedLiters: Number(data.receivedLiters ?? 0),
            remainingLiters: Number(data.remainingLiters ?? 0),
            odometerKm: Number(data.odometerKm ?? 0),
            status: data.status === 'settled' ? 'settled' : 'pending',
            notes: String(data.notes ?? ''),
            entrySource:
              data.entrySource === 'auto' || d.id.startsWith('auto_') ? 'auto' : 'manual',
            linkedTripId: String(data.linkedTripId ?? ''),
            createdAtMs: createdTs?.toMillis?.() ?? 0,
            updatedAtMs: updatedTs?.toMillis?.() ?? 0,
          });
        });
        list.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
        setAllDieselLogs(list);
        dieselReady = true;
        markReady();
      },
      (err) => {
        dieselReady = true;
        markReady();
        handleFirestoreError(err, OperationType.LIST, 'collectionGroup/dieselLogs');
      }
    );

    const unsubAdmins = onSnapshot(
      collection(db, 'admins'),
      (snap) => {
        const list: AdminUserRecord[] = [];
        snap.forEach((d) => {
          const data = d.data() as Partial<AdminUserRecord>;
          list.push({
            uid: data.uid || d.id,
            email: data.email || '',
            role: data.role === 'superadmin' ? 'superadmin' : 'admin',
            addedBy: data.addedBy || '',
          });
        });
        setAdminUsers(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'admins');
      }
    );

    return () => {
      unsubProfiles();
      unsubTrips();
      unsubDiesel();
      unsubAdmins();
    };
  }, []);

  const driverNameMap = useMemo(() => {
    const map = new Map<string, DriverProfile>();
    allDrivers.forEach((d) => map.set(d.uid, d));
    return map;
  }, [allDrivers]);

  const ownerUidOptions = useMemo(() => {
    const ids = new Set<string>();
    ids.add(adminUid);
    allDrivers.forEach((d) => ids.add(d.uid));
    allTrips.forEach((t) => t.ownerId && ids.add(t.ownerId));
    allDieselLogs.forEach((d) => d.ownerId && ids.add(d.ownerId));
    return Array.from(ids);
  }, [adminUid, allDrivers, allTrips, allDieselLogs]);

  const platformStats = useMemo(() => {
    const totalTripAmount = allTrips.reduce((s, t) => s + t.tripAmount, 0);
    const totalRemainingTrip = allTrips.reduce((s, t) => s + t.remainingAmount, 0);
    const totalMokhalpha = allTrips.reduce((s, t) => s + t.mokhalphaAmount, 0);
    const totalDieselRemaining = allDieselLogs.reduce((s, d) => s + d.remainingAmount, 0);
    return {
      driverCount: ownerUidOptions.length,
      tripCount: allTrips.length,
      dieselCount: allDieselLogs.length,
      totalTripAmount,
      totalRemainingTrip,
      totalMokhalpha,
      totalDieselRemaining,
    };
  }, [allTrips, allDieselLogs, ownerUidOptions]);

  const filteredDrivers = useMemo(() => {
    const q = driverSearch.trim().toLowerCase();
    if (!q) return allDrivers;
    return allDrivers.filter((d) =>
      [d.driverName, d.truckPlate, d.transportCompany, d.phone, d.uid]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [allDrivers, driverSearch]);

  const filteredTrips = useMemo(() => {
    const q = tripSearch.trim().toLowerCase();
    return allTrips.filter((t) => {
      if (driverFilterUid !== 'all' && t.ownerId !== driverFilterUid) return false;
      if (tripStatusFilter !== 'all' && t.paymentStatus !== tripStatusFilter) return false;
      const itemScope: TripScope = t.tripScope === 'international' ? 'international' : 'local';
      if (tripScopeFilter !== 'all' && itemScope !== tripScopeFilter) return false;
      if (!q) return true;
      const driverName = driverNameMap.get(t.ownerId)?.driverName ?? '';
      return [
        t.deliveryNo,
        t.tripFrom,
        t.tripTo,
        itemScope,
        t.mokhalphaDetails,
        t.ownerId,
        driverName,
        t.date,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [allTrips, driverFilterUid, tripStatusFilter, tripScopeFilter, tripSearch, driverNameMap]);

  const filteredDiesel = useMemo(() => {
    const q = dieselSearch.trim().toLowerCase();
    return allDieselLogs.filter((d) => {
      if (driverFilterUid !== 'all' && d.ownerId !== driverFilterUid) return false;
      if (dieselStatusFilter !== 'all' && d.status !== dieselStatusFilter) return false;
      if (!q) return true;
      const driverName = driverNameMap.get(d.ownerId)?.driverName ?? '';
      return [d.stationOrRoute, d.deliveryNo, d.notes, d.ownerId, driverName, d.date]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [allDieselLogs, driverFilterUid, dieselStatusFilter, dieselSearch, driverNameMap]);

  // --- Save Global SiteConfig ---
  const saveGlobalConfig = async (nextDraft: SiteConfig) => {
    const rawClient = nextDraft.adsenseClientId.trim();
    if (rawClient && !VALIDATION_BOUNDS.adsenseClientIdPattern.test(rawClient)) {
      showToast('err', 'AdSense Publisher ID must match format ca-pub-1234567890123456.');
      return;
    }
    const slotPairs: Array<[string, string]> = [
      ['Top Banner Slot ID', nextDraft.adSlotTopId.trim()],
      ['Ledger Banner Slot ID', nextDraft.adSlotLedgerId.trim()],
      ['Public Pages Slot ID', nextDraft.adSlotPublicId.trim()],
      ['Footer Banner Slot ID', nextDraft.adSlotFooterId.trim()],
    ];
    for (const [label, val] of slotPairs) {
      if (val && !VALIDATION_BOUNDS.adSlotIdPattern.test(val)) {
        showToast('err', `${label} must be 5 to 20 digits only.`);
        return;
      }
    }

    setSavingConfig(true);
    try {
      const normalized = normalizeSiteConfig({ ...nextDraft, updatedBy: adminUid });
      const ref = doc(db, 'siteConfig', 'global');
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
      showToast('ok', 'Website controls saved and applied live across the app.');
    } catch (err) {
      showToast('err', 'Failed to save website controls.');
      handleFirestoreError(err, OperationType.WRITE, 'siteConfig/global');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleResetVisitorCount = async () => {
    try {
      const ref = doc(db, 'siteStats', 'visitors');
      await setDoc(ref, {
        id: 'visitors',
        totalVisits: 0,
        updatedAt: serverTimestamp(),
      });
      showToast('ok', 'Visitor counter reset to 0.');
    } catch (err) {
      showToast('err', 'Unable to reset visitor count.');
      handleFirestoreError(err, OperationType.WRITE, 'siteStats/visitors');
    }
  };

  // --- Save CMS Page ---
  const handleSaveCmsPage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPage(true);
    try {
      const sanitized = sanitizeSitePagePayload(selectedCmsPage, pageDraft, adminUid);
      const ref = doc(db, 'sitePages', selectedCmsPage);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          ...sanitized,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...sanitized,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      // Sync hidden footer page flag into siteConfig
      const nextHidden = new Set(configDraft.hiddenFooterPages);
      if (sanitized.isHidden) {
        nextHidden.add(selectedCmsPage);
      } else {
        nextHidden.delete(selectedCmsPage);
      }
      const nextConfig = { ...configDraft, hiddenFooterPages: Array.from(nextHidden) };
      setConfigDraft(nextConfig);
      await saveGlobalConfig(nextConfig);

      showToast('ok', `Saved "${PAGE_LABELS[selectedCmsPage]}" page changes.`);
    } catch (err) {
      showToast('err', 'Failed to save page content.');
      handleFirestoreError(err, OperationType.WRITE, `sitePages/${selectedCmsPage}`);
    } finally {
      setSavingPage(false);
    }
  };

  const handleResetCmsPage = () => {
    setConfirmDelete({
      kind: 'page',
      title: `Reset "${PAGE_LABELS[selectedCmsPage]}" to Default?`,
      detail: 'This removes your custom page edits and restores the built-in default content.',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'sitePages', selectedCmsPage));
          const nextHidden = configDraft.hiddenFooterPages.filter((k) => k !== selectedCmsPage);
          const nextConfig = { ...configDraft, hiddenFooterPages: nextHidden };
          setConfigDraft(nextConfig);
          await saveGlobalConfig(nextConfig);
          showToast('ok', `Restored default content for "${PAGE_LABELS[selectedCmsPage]}".`);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `sitePages/${selectedCmsPage}`);
        }
      },
    });
  };

  // --- Driver Profile Edit / Delete ---
  const openEditDriver = (driver: DriverProfile) => {
    setEditingDriver(driver);
    setDriverDraft({
      driverName: driver.driverName,
      truckPlate: driver.truckPlate,
      transportCompany: driver.transportCompany,
      phone: driver.phone,
      fleetTitle: driver.fleetTitle || '',
    });
  };

  const handleSaveDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDriver) return;
    setSavingDriver(true);
    try {
      const ref = doc(db, 'users', editingDriver.uid, 'profile', 'info');
      const snap = await getDoc(ref);
      const payload = {
        uid: editingDriver.uid,
        driverName:
          driverDraft.driverName.trim().slice(0, VALIDATION_BOUNDS.driverNameMaxLength) || 'Driver',
        truckPlate: driverDraft.truckPlate.trim().slice(0, VALIDATION_BOUNDS.truckPlateMaxLength),
        transportCompany: driverDraft.transportCompany
          .trim()
          .slice(0, VALIDATION_BOUNDS.transportCompanyMaxLength),
        phone: driverDraft.phone.trim().slice(0, VALIDATION_BOUNDS.phoneMaxLength),
        fleetTitle: driverDraft.fleetTitle.trim().slice(0, VALIDATION_BOUNDS.fleetTitleMaxLength),
      };
      if (snap.exists()) {
        await updateDoc(ref, {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setEditingDriver(null);
      showToast('ok', `Updated profile for ${payload.driverName}.`);
    } catch (err) {
      showToast('err', 'Failed to update driver profile.');
      handleFirestoreError(err, OperationType.WRITE, `users/${editingDriver.uid}/profile/info`);
    } finally {
      setSavingDriver(false);
    }
  };

  const requestDeleteDriver = (driver: DriverProfile) => {
    setConfirmDelete({
      kind: 'profile',
      title: `Delete Driver Profile "${driver.driverName}"?`,
      detail: `Removes profile info for UID ${driver.uid}. Their trips/diesel logs remain unless deleted individually.`,
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'users', driver.uid, 'profile', 'info'));
          showToast('ok', `Deleted driver profile "${driver.driverName}".`);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${driver.uid}/profile/info`);
        }
      },
    });
  };

  // --- Trip Create / Edit / View Scan / Delete ---
  const openCreateTrip = () => {
    const targetUid = driverFilterUid !== 'all' ? driverFilterUid : ownerUidOptions[0] || adminUid;
    setTripModalState({
      mode: 'create',
      ownerId: targetUid,
      hasScan: false,
      date: getTodayDateString(),
      offLoadingDate: '',
      deliveryNo: '',
      tripFrom: SAUDI_HUBS[0],
      tripTo: SAUDI_HUBS[1],
      tripScope: tripScopeFilter === 'international' ? 'international' : 'local',
      tripAmount: '0',
      amountReceived: '0',
      mokhalphaDetails: '',
      mokhalphaAmount: '0',
      paymentStatus: 'unpaid',
      deliveryNoteHandedOver: false,
      handoverDate: '',
      notes: '',
    });
  };

  const openEditTrip = (trip: TripRecord) => {
    setTripModalState({
      mode: 'edit',
      ownerId: trip.ownerId,
      tripId: trip.id,
      hasScan: trip.hasScan,
      date: trip.date || getTodayDateString(),
      offLoadingDate: trip.offLoadingDate || '',
      deliveryNo: trip.deliveryNo,
      tripFrom: trip.tripFrom,
      tripTo: trip.tripTo,
      tripScope: trip.tripScope === 'international' ? 'international' : 'local',
      tripAmount: String(trip.tripAmount),
      amountReceived: String(trip.amountReceived),
      mokhalphaDetails: trip.mokhalphaDetails,
      mokhalphaAmount: String(trip.mokhalphaAmount),
      paymentStatus: trip.paymentStatus,
      deliveryNoteHandedOver: Boolean(trip.deliveryNoteHandedOver),
      handoverDate: trip.handoverDate || '',
      notes: trip.notes,
    });
  };

  const handleSaveTripAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tripModalState) return;
    setSavingTrip(true);
    try {
      const ownerId = sanitizeId(tripModalState.ownerId);
      const tripId =
        tripModalState.mode === 'edit' && tripModalState.tripId
          ? sanitizeId(tripModalState.tripId)
          : sanitizeId(`trip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);

      const total = Math.max(0, Math.min(VALIDATION_BOUNDS.maxCurrencyAmount, Number(tripModalState.tripAmount) || 0));
      const received = Math.max(0, Math.min(VALIDATION_BOUNDS.maxCurrencyAmount, Number(tripModalState.amountReceived) || 0));
      const remaining = tripModalState.paymentStatus === 'paid' ? 0 : Math.max(0, total - received);
      const mokhalpha = Math.max(0, Math.min(VALIDATION_BOUNDS.maxCurrencyAmount, Number(tripModalState.mokhalphaAmount) || 0));

      const safeDate = VALIDATION_BOUNDS.datePattern.test(tripModalState.date)
        ? tripModalState.date
        : getTodayDateString();
      const safeOffDate = VALIDATION_BOUNDS.datePattern.test(tripModalState.offLoadingDate)
        ? tripModalState.offLoadingDate
        : '';
      const safeHandoverDate = VALIDATION_BOUNDS.datePattern.test(tripModalState.handoverDate)
        ? tripModalState.handoverDate
        : '';

      const payload = {
        id: tripId,
        ownerId,
        date: safeDate,
        offLoadingDate: safeOffDate,
        deliveryNo:
          tripModalState.deliveryNo.trim().slice(0, VALIDATION_BOUNDS.deliveryNoMaxLength) ||
          `DN-${Date.now().toString().slice(-5)}`,
        tripFrom: tripModalState.tripFrom.trim().slice(0, VALIDATION_BOUNDS.cityMaxLength) || 'Riyadh',
        tripTo: tripModalState.tripTo.trim().slice(0, VALIDATION_BOUNDS.cityMaxLength) || 'Jeddah',
        tripScope: tripModalState.tripScope,
        tripAmount: total,
        amountReceived: tripModalState.paymentStatus === 'paid' ? total : received,
        remainingAmount: remaining,
        mokhalphaDetails: tripModalState.mokhalphaDetails
          .trim()
          .slice(0, VALIDATION_BOUNDS.mokhalphaDetailsMaxLength),
        mokhalphaAmount: mokhalpha,
        paymentStatus: tripModalState.paymentStatus,
        deliveryNoteHandedOver: tripModalState.deliveryNoteHandedOver,
        handoverDate: tripModalState.deliveryNoteHandedOver ? safeHandoverDate : '',
        notes: tripModalState.notes.trim().slice(0, VALIDATION_BOUNDS.notesMaxLength),
        hasScan: tripModalState.hasScan,
      };

      const ref = doc(db, 'users', ownerId, 'trips', tripId);
      if (tripModalState.mode === 'edit') {
        await updateDoc(ref, {
          ...payload,
          updatedAt: serverTimestamp(),
        });
        showToast('ok', `Updated trip ${payload.deliveryNo}.`);
      } else {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('ok', `Created trip ${payload.deliveryNo} for driver ${ownerId}.`);
      }
      setTripModalState(null);
    } catch (err) {
      showToast('err', 'Failed to save trip record.');
      handleFirestoreError(
        err,
        OperationType.WRITE,
        `users/${tripModalState.ownerId}/trips/${tripModalState.tripId || 'new'}`
      );
    } finally {
      setSavingTrip(false);
    }
  };

  const handleViewTripScan = async (trip: TripRecord) => {
    try {
      const scanSnap = await getDoc(doc(db, 'users', trip.ownerId, 'tripScans', trip.id));
      if (!scanSnap.exists()) {
        showToast('err', 'No attachment scan found for this trip.');
        return;
      }
      const data = scanSnap.data() as { imageDataUrl?: string; mimeType?: string };
      if (data.imageDataUrl) {
        setScanViewer({
          deliveryNo: trip.deliveryNo,
          dataUrl: data.imageDataUrl,
          mimeType: data.mimeType || 'image/jpeg',
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${trip.ownerId}/tripScans/${trip.id}`);
    }
  };

  const requestDeleteTrip = (trip: TripRecord) => {
    setConfirmDelete({
      kind: 'trip',
      title: `Delete Trip #${trip.deliveryNo}?`,
      detail: `Permanently deletes trip (${trip.tripFrom} -> ${trip.tripTo}, SAR ${formatSAR(trip.tripAmount)}) and any attached scan.`,
      onConfirm: async () => {
        try {
          const batch = writeBatch(db);
          batch.delete(doc(db, 'users', trip.ownerId, 'trips', trip.id));
          if (trip.hasScan) {
            batch.delete(doc(db, 'users', trip.ownerId, 'tripScans', trip.id));
          }
          await batch.commit();
          showToast('ok', `Deleted trip #${trip.deliveryNo}.`);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${trip.ownerId}/trips/${trip.id}`);
        }
      },
    });
  };

  // --- Diesel Create / Edit / Delete ---
  const openCreateDiesel = () => {
    const targetUid = driverFilterUid !== 'all' ? driverFilterUid : ownerUidOptions[0] || adminUid;
    setDieselModalState({
      mode: 'create',
      ownerId: targetUid,
      date: getTodayDateString(),
      stationOrRoute: '',
      deliveryNo: '',
      paymentMethod: 'company_pump',
      totalAmount: '0',
      receivedAmount: '0',
      totalLiters: '0',
      receivedLiters: '0',
      odometerKm: '0',
      status: 'pending',
      notes: '',
      entrySource: 'manual',
      linkedTripId: '',
    });
  };

  const openEditDiesel = (d: DieselRecord) => {
    setDieselModalState({
      mode: 'edit',
      ownerId: d.ownerId,
      dieselId: d.id,
      date: d.date || getTodayDateString(),
      stationOrRoute: d.stationOrRoute,
      deliveryNo: d.deliveryNo,
      paymentMethod: d.paymentMethod,
      totalAmount: String(d.totalAmount),
      receivedAmount: String(d.receivedAmount),
      totalLiters: String(d.totalLiters),
      receivedLiters: String(d.receivedLiters),
      odometerKm: String(d.odometerKm),
      status: d.status,
      notes: d.notes,
      entrySource: d.entrySource === 'auto' || d.id.startsWith('auto_') ? 'auto' : 'manual',
      linkedTripId: d.linkedTripId || '',
    });
  };

  const handleSaveDieselAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dieselModalState) return;
    setSavingDiesel(true);
    try {
      const ownerId = sanitizeId(dieselModalState.ownerId);
      const dieselId =
        dieselModalState.mode === 'edit' && dieselModalState.dieselId
          ? sanitizeId(dieselModalState.dieselId)
          : sanitizeId(`diesel_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);

      const totalAmt = Math.max(0, Math.min(VALIDATION_BOUNDS.maxCurrencyAmount, Number(dieselModalState.totalAmount) || 0));
      const recAmt =
        dieselModalState.status === 'settled'
          ? totalAmt
          : Math.max(0, Math.min(VALIDATION_BOUNDS.maxCurrencyAmount, Number(dieselModalState.receivedAmount) || 0));
      const remAmt = Math.max(0, totalAmt - recAmt);

      const totalLit = Math.max(0, Math.min(VALIDATION_BOUNDS.maxLiters, Number(dieselModalState.totalLiters) || 0));
      const recLit =
        dieselModalState.status === 'settled'
          ? totalLit
          : Math.max(0, Math.min(VALIDATION_BOUNDS.maxLiters, Number(dieselModalState.receivedLiters) || 0));
      const remLit = Math.max(0, totalLit - recLit);

      const safeDate = VALIDATION_BOUNDS.datePattern.test(dieselModalState.date)
        ? dieselModalState.date
        : getTodayDateString();

      const payload = {
        id: dieselId,
        ownerId,
        date: safeDate,
        stationOrRoute:
          dieselModalState.stationOrRoute.trim().slice(0, VALIDATION_BOUNDS.stationMaxLength) ||
          'Fuel Station',
        deliveryNo: dieselModalState.deliveryNo.trim().slice(0, VALIDATION_BOUNDS.deliveryNoMaxLength),
        paymentMethod: dieselModalState.paymentMethod,
        totalAmount: totalAmt,
        receivedAmount: recAmt,
        remainingAmount: remAmt,
        totalLiters: totalLit,
        receivedLiters: recLit,
        remainingLiters: remLit,
        odometerKm: Math.max(0, Math.min(VALIDATION_BOUNDS.maxOdometerKm, Number(dieselModalState.odometerKm) || 0)),
        status: dieselModalState.status,
        notes: dieselModalState.notes.trim().slice(0, VALIDATION_BOUNDS.notesMaxLength),
        entrySource: dieselModalState.entrySource || 'manual',
        linkedTripId: (dieselModalState.linkedTripId || '').slice(0, VALIDATION_BOUNDS.idMaxLength),
      };

      const ref = doc(db, 'users', ownerId, 'dieselLogs', dieselId);
      if (dieselModalState.mode === 'edit') {
        await updateDoc(ref, {
          ...payload,
          updatedAt: serverTimestamp(),
        });
        showToast('ok', `Updated diesel log (${payload.stationOrRoute}).`);
      } else {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('ok', `Created diesel log for driver ${ownerId}.`);
      }
      setDieselModalState(null);
    } catch (err) {
      showToast('err', 'Failed to save diesel record.');
      handleFirestoreError(
        err,
        OperationType.WRITE,
        `users/${dieselModalState.ownerId}/dieselLogs/${dieselModalState.dieselId || 'new'}`
      );
    } finally {
      setSavingDiesel(false);
    }
  };

  const requestDeleteDiesel = (d: DieselRecord) => {
    setConfirmDelete({
      kind: 'diesel',
      title: `Delete Diesel Entry (${d.stationOrRoute})?`,
      detail: `Deletes diesel record dated ${d.date} (SAR ${formatSAR(d.totalAmount)}).`,
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'users', d.ownerId, 'dieselLogs', d.id));
          showToast('ok', `Deleted diesel record.`);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${d.ownerId}/dieselLogs/${d.id}`);
        }
      },
    });
  };

  // --- Admin User Add / Delete ---
  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const uid = newAdminUid.trim();
    const email = newAdminEmail.trim().toLowerCase();
    if (!VALIDATION_BOUNDS.idPattern.test(uid)) {
      showToast('err', 'Admin UID must contain only letters, numbers, underscores, or hyphens.');
      return;
    }
    if (!email.includes('@') || email.length < 3) {
      showToast('err', 'Please enter a valid verified email address.');
      return;
    }
    setSavingAdmin(true);
    try {
      const ref = doc(db, 'admins', uid);
      const snap = await getDoc(ref);
      const payload = {
        uid,
        email: email.slice(0, VALIDATION_BOUNDS.adminEmailMaxLength),
        role: 'admin' as const,
        addedBy: adminUid.slice(0, VALIDATION_BOUNDS.idMaxLength),
      };
      if (snap.exists()) {
        await updateDoc(ref, { ...payload, updatedAt: serverTimestamp() });
      } else {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setNewAdminUid('');
      setNewAdminEmail('');
      showToast('ok', `Granted admin access to ${email}.`);
    } catch (err) {
      showToast('err', 'Failed to save admin access.');
      handleFirestoreError(err, OperationType.WRITE, `admins/${uid}`);
    } finally {
      setSavingAdmin(false);
    }
  };

  const requestRemoveAdmin = (adm: AdminUserRecord) => {
    setConfirmDelete({
      kind: 'admin',
      title: `Revoke Admin Access (${adm.email})?`,
      detail: `Removes ${adm.uid} from /admins. Note: ${ADMIN_BOOTSTRAP_EMAIL} retains root access.`,
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'admins', adm.uid));
          showToast('ok', `Removed admin ${adm.email}.`);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `admins/${adm.uid}`);
        }
      },
    });
  };

  const runConfirmedDelete = async () => {
    if (!confirmDelete) return;
    setDeletingBusy(true);
    try {
      await confirmDelete.onConfirm();
      setConfirmDelete(null);
    } finally {
      setDeletingBusy(false);
    }
  };

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview & Controls', icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
    { id: 'drivers', label: `Drivers (${allDrivers.length})`, icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'trips', label: `All Trips (${allTrips.length})`, icon: <Truck className="w-3.5 h-3.5" /> },
    { id: 'diesel', label: `Diesel Logs (${allDieselLogs.length})`, icon: <Fuel className="w-3.5 h-3.5" /> },
    { id: 'pages', label: 'Pages CMS', icon: <FileEdit className="w-3.5 h-3.5" /> },
    { id: 'settings', label: 'Site & Admins', icon: <Settings2 className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-5">
      {/* Executive Header */}
      <section className="bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950 text-white rounded-2xl border border-slate-700 border-b-4 border-b-slate-950 p-4 sm:p-5 shadow-[0_14px_30px_-10px_rgba(15,23,42,0.45)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 flex items-center justify-center shrink-0 border-b-2 border-amber-700">
              <Shield className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight">
                  Master Admin Control Panel
                </h1>
                <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase bg-amber-400/20 text-amber-200 border border-amber-400/30 rounded-md">
                  Hidden Admin Mode
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Signed in as verified admin <span className="font-mono text-emerald-300">{adminEmail}</span> — Full website, CMS, user &amp; ledger control.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {driverFilterUid !== 'all' && (
              <button
                type="button"
                onClick={() => setDriverFilterUid('all')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-amber-200 rounded-lg border border-white/15 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Clear Driver Filter ({driverNameMap.get(driverFilterUid)?.driverName || driverFilterUid.slice(0, 8)})
              </button>
            )}
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono bg-sky-500/20 text-sky-100 border border-sky-400/30 rounded-lg">
              <Users className="w-3.5 h-3.5 text-emerald-300" />
              {onlineUsers.length} Online Now
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono bg-white/10 text-slate-100 border border-white/15 rounded-lg">
              <Eye className="w-3.5 h-3.5 text-amber-300" />
              {new Intl.NumberFormat('en-US').format(totalVisitors ?? 0)} Visitors
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 rounded-lg">
              <Database className="w-3.5 h-3.5" />
              {loadingData ? 'Syncing Firestore...' : 'Live Cloud Sync'}
            </span>
          </div>
        </div>

        {/* Admin Navigation Tabs */}
        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap gap-1.5">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-b-2 border-amber-700 shadow-sm'
                    : 'bg-white/5 text-slate-200 hover:bg-white/15 hover:text-white border border-white/10'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {statusBanner && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-3 ${
            statusBanner.type === 'ok'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-red-50 border-red-300 text-red-900'
          }`}
        >
          <span>{statusBanner.text}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="p-1 rounded-md hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: OVERVIEW & LIVE SITE CONTROLS */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 border-b-4 border-b-sky-600 rounded-2xl p-4 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.12)]">
              <p className="text-xs font-semibold text-slate-500 uppercase">Registered Drivers</p>
              <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {platformStats.driverCount}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {allDrivers.length} saved profiles
              </p>
            </div>
            <div className="bg-white border border-slate-200 border-b-4 border-b-emerald-600 rounded-2xl p-4 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.12)]">
              <p className="text-xs font-semibold text-slate-500 uppercase">All Trips Freight</p>
              <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                SAR {formatSAR(platformStats.totalTripAmount)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {platformStats.tripCount} total trip entries
              </p>
            </div>
            <div className="bg-white border border-slate-200 border-b-4 border-b-amber-600 rounded-2xl p-4 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.12)]">
              <p className="text-xs font-semibold text-slate-500 uppercase">Pending Collection</p>
              <p className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">
                SAR {formatSAR(platformStats.totalRemainingTrip)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Diesel due: SAR {formatSAR(platformStats.totalDieselRemaining)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 border-b-4 border-b-rose-600 rounded-2xl p-4 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.12)]">
              <p className="text-xs font-semibold text-slate-500 uppercase">Total Mokhalpha Fines</p>
              <p className="text-2xl font-bold text-rose-700 mt-1 tabular-nums">
                SAR {formatSAR(platformStats.totalMokhalpha)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {platformStats.dieselCount} diesel logs tracked
              </p>
            </div>
          </div>

          {/* Live Online Users & Non-Admin Visitor Counter (Admin Only) */}
          <section className="bg-white border border-slate-200 border-b-4 border-b-emerald-600 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.12)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  Live Active Users &amp; Website Visitors (Admin Only View)
                </h2>
                <p className="text-xs text-slate-500">
                  Shows non-admin users currently active within the last 2 minutes. Admin logins are excluded from both online &amp; visitor counts.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 tabular-nums">
                  Online Right Now: {onlineUsers.length}
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-bold text-sky-900 tabular-nums">
                  Total Visitors: {new Intl.NumberFormat('en-US').format(totalVisitors ?? 0)}
                </div>
                <button
                  type="button"
                  onClick={() => void handleResetVisitorCount()}
                  className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-300 rounded-xl hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 cursor-pointer"
                >
                  Reset Visitors
                </button>
              </div>
            </div>

            {onlineUsers.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-300 rounded-xl">
                No non-admin drivers or visitors are active right now.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {onlineUsers.map((sess) => {
                  const ageSeconds = Math.max(0, Math.round((Date.now() - sess.lastSeenAtMs) / 1000));
                  return (
                    <div
                      key={sess.sessionId}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2.5 min-w-0"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {sess.displayName}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {sess.visitorType === 'driver' ? 'Signed-in Driver' : 'Guest / Visitor'} · Screen:{' '}
                          <span className="font-mono text-slate-700">{sess.activeView}</span>
                        </p>
                      </div>
                      <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-emerald-100 text-emerald-800 rounded-md shrink-0">
                        {ageSeconds < 10 ? 'Active now' : `${ageSeconds}s ago`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Quick Site-Wide Feature & Access Toggles */}
            <section className="bg-white border border-slate-200 border-b-4 border-b-slate-300 rounded-2xl p-5 space-y-4 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.12)]">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900">
                    Website Feature &amp; Module Controls
                  </h2>
                  <p className="text-xs text-slate-500">
                    Instantly enable or hide features for all users across the website.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={savingConfig}
                  onClick={() => void saveGlobalConfig(configDraft)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-gradient-to-b from-emerald-500 to-emerald-700 border-b-3 border-b-emerald-900 rounded-xl hover:brightness-105 cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingConfig ? 'Saving...' : 'Save Controls'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(
                  [
                    { key: 'enableTripsModule', label: 'Trips Ledger Module' },
                    { key: 'enableDieselModule', label: 'Diesel Account Module' },
                    { key: 'enableMokhalphaModule', label: 'Mokhalpha Fines Module' },
                    { key: 'enableReportsModule', label: 'Reports & A4 Exports' },
                    { key: 'enableGuestMode', label: 'Allow Guest Sessions' },
                    { key: 'enableBiometricLogin', label: 'FaceID / Fingerprint Login' },
                    { key: 'enablePwaInstall', label: 'Mobile App Install Button' },
                    { key: 'showFooter', label: 'Show Website Footer' },
                    { key: 'adsEnabled', label: 'Google Ads / AdSense Slots' },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100/70"
                  >
                    <span className="text-xs font-semibold text-slate-800">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(configDraft[item.key])}
                      onChange={(e) =>
                        setConfigDraft((prev) => ({ ...prev, [item.key]: e.target.checked }))
                      }
                      className="w-4 h-4 accent-emerald-700 cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            </section>

            {/* Maintenance Mode & Announcement Banner */}
            <section className="bg-white border border-slate-200 border-b-4 border-b-slate-300 rounded-2xl p-5 space-y-4 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.12)]">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900">
                    Announcement &amp; Maintenance Control
                  </h2>
                  <p className="text-xs text-slate-500">
                    Broadcast a live notice or pause non-admin workspace access.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={savingConfig}
                  onClick={() => void saveGlobalConfig(configDraft)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-gradient-to-b from-slate-700 to-slate-900 border-b-3 border-b-slate-950 rounded-xl hover:brightness-110 cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  Apply Live
                </button>
              </div>

              <div className="space-y-3">
                <label className="flex items-center justify-between p-3 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-700" />
                    <span className="text-xs font-bold text-slate-900">
                      Maintenance Mode (Locks Regular Users Only)
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={configDraft.maintenanceMode}
                    onChange={(e) =>
                      setConfigDraft((prev) => ({ ...prev, maintenanceMode: e.target.checked }))
                    }
                    className="w-4 h-4 accent-amber-700 cursor-pointer"
                  />
                </label>

                <input
                  type="text"
                  maxLength={VALIDATION_BOUNDS.maintenanceMessageMaxLength}
                  value={configDraft.maintenanceMessage}
                  onChange={(e) =>
                    setConfigDraft((prev) => ({ ...prev, maintenanceMessage: e.target.value }))
                  }
                  placeholder="Maintenance message shown to users..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl"
                />

                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={configDraft.announcementEnabled}
                        onChange={(e) =>
                          setConfigDraft((prev) => ({
                            ...prev,
                            announcementEnabled: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 accent-emerald-700"
                      />
                      Show Global Announcement Banner
                    </label>
                    <select
                      value={configDraft.announcementTone}
                      onChange={(e) =>
                        setConfigDraft((prev) => ({
                          ...prev,
                          announcementTone: e.target.value as SiteConfig['announcementTone'],
                        }))
                      }
                      className="px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="info">Info (Sky)</option>
                      <option value="warning">Warning (Amber)</option>
                      <option value="alert">Urgent (Red)</option>
                    </select>
                  </div>

                  <textarea
                    rows={2}
                    maxLength={VALIDATION_BOUNDS.announcementTextMaxLength}
                    value={configDraft.announcementText}
                    onChange={(e) =>
                      setConfigDraft((prev) => ({ ...prev, announcementText: e.target.value }))
                    }
                    placeholder="Write announcement message shown at the top of the website..."
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl resize-y"
                  />
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: DRIVERS & PROFILES */}
      {activeTab === 'drivers' && (
        <section className="bg-white border border-slate-200 border-b-4 border-b-slate-300 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.12)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">All Driver Profiles</h2>
              <p className="text-xs text-slate-500">
                Inspect any driver, filter their ledgers, edit profile info, or remove profile records.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={driverSearch}
                onChange={(e) => setDriverSearch(e.target.value)}
                placeholder="Search name, plate, phone, UID..."
                className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          {filteredDrivers.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-300 rounded-xl">
              No driver profiles match your filter yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                    <th className="py-2.5 pe-3">Driver</th>
                    <th className="py-2.5 px-3">Truck / Company</th>
                    <th className="py-2.5 px-3">Phone</th>
                    <th className="py-2.5 px-3">Activity</th>
                    <th className="py-2.5 ps-3 text-right">Admin Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDrivers.map((d) => {
                    const tripCount = allTrips.filter((t) => t.ownerId === d.uid).length;
                    const dieselCount = allDieselLogs.filter((l) => l.ownerId === d.uid).length;
                    return (
                      <tr key={d.uid} className="hover:bg-slate-50/80">
                        <td className="py-3 pe-3">
                          <p className="font-bold text-slate-900">{d.driverName}</p>
                          <p className="text-[11px] font-mono text-slate-500">{d.uid}</p>
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-medium text-slate-800">{d.truckPlate || '—'}</p>
                          <p className="text-[11px] text-slate-500">{d.transportCompany || '—'}</p>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-700">{d.phone || '—'}</td>
                        <td className="py-3 px-3">
                          <span className="font-semibold text-slate-700">
                            {tripCount} trips · {dieselCount} diesel
                          </span>
                        </td>
                        <td className="py-3 ps-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setDriverFilterUid(d.uid);
                                setActiveTab('trips');
                              }}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-sky-50 text-sky-800 border border-sky-200 rounded-lg hover:bg-sky-100 cursor-pointer"
                            >
                              Trips
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditDriver(d)}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-200 cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => requestDeleteDriver(d)}
                              className="p-1.5 text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 cursor-pointer"
                              aria-label={`Delete ${d.driverName}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: ALL TRIPS & MOKHALPHA */}
      {activeTab === 'trips' && (
        <section className="bg-white border border-slate-200 border-b-4 border-b-slate-300 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.12)]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">All Trips &amp; Violations Control</h2>
              <p className="text-xs text-slate-500">
                Create, edit (even settled trips), inspect scans, or delete any trip across all drivers.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute start-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={tripSearch}
                  onChange={(e) => setTripSearch(e.target.value)}
                  placeholder="Delivery #, route, driver..."
                  className="ps-8 pe-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl w-44 sm:w-52"
                />
              </div>
              <select
                value={driverFilterUid}
                onChange={(e) => setDriverFilterUid(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl"
              >
                <option value="all">All Drivers</option>
                {ownerUidOptions.map((uid) => (
                  <option key={uid} value={uid}>
                    {driverNameMap.get(uid)?.driverName || uid}
                  </option>
                ))}
              </select>
              <select
                value={tripScopeFilter}
                onChange={(e) => setTripScopeFilter(e.target.value as TripScopeFilter)}
                className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl"
              >
                <option value="all">All Routes</option>
                <option value="local">Local (KSA)</option>
                <option value="international">International</option>
              </select>
              <select
                value={tripStatusFilter}
                onChange={(e) => setTripStatusFilter(e.target.value as 'all' | PaymentStatus)}
                className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl"
              >
                <option value="all">All Status</option>
                <option value="unpaid">Unpaid</option>
                <option value="paid">Paid</option>
              </select>
              <button
                type="button"
                onClick={openCreateTrip}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-gradient-to-b from-emerald-500 to-emerald-700 border-b-2 border-b-emerald-900 rounded-xl hover:brightness-105 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Trip
              </button>
            </div>
          </div>

          {filteredTrips.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-300 rounded-xl">
              No trips match your current filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                    <th className="py-2.5 pe-3">Date / Delivery #</th>
                    <th className="py-2.5 px-3">Driver</th>
                    <th className="py-2.5 px-3">Route</th>
                    <th className="py-2.5 px-3">Freight / Pending</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 ps-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTrips.map((trip) => {
                    const driver = driverNameMap.get(trip.ownerId);
                    return (
                      <tr key={`${trip.ownerId}_${trip.id}`} className="hover:bg-slate-50/80">
                        <td className="py-3 pe-3">
                          <p className="font-mono font-semibold text-slate-900">#{trip.deliveryNo}</p>
                          <p className="text-[11px] text-slate-500">
                            Load: {trip.date}
                            {trip.offLoadingDate ? ` · Unload: ${trip.offLoadingDate}` : ''}
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-slate-800">
                            {driver?.driverName || 'Driver'}
                          </p>
                          <p className="text-[10px] font-mono text-slate-500">
                            {trip.ownerId.slice(0, 12)}...
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-medium text-slate-800">
                            {trip.tripFrom} → {trip.tripTo}
                          </p>
                          <p
                            className={`text-[11px] font-semibold ${
                              trip.tripScope === 'international'
                                ? 'text-indigo-700'
                                : 'text-sky-700'
                            }`}
                          >
                            {trip.tripScope === 'international' ? 'International' : 'Local (KSA)'}
                          </p>
                          {trip.mokhalphaAmount > 0 && (
                            <p className="text-[11px] text-rose-700">
                              Fine: SAR {formatSAR(trip.mokhalphaAmount)}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-3 tabular-nums">
                          <p className="font-semibold text-slate-900">
                            SAR {formatSAR(trip.tripAmount)}
                          </p>
                          <p className="text-[11px] text-amber-700">
                            Pending: SAR {formatSAR(trip.remainingAmount)}
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 text-[11px] font-bold rounded-md ${
                              trip.paymentStatus === 'paid'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {trip.paymentStatus.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-3 ps-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {trip.hasScan && (
                              <button
                                type="button"
                                onClick={() => void handleViewTripScan(trip)}
                                className="px-2 py-1 text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg hover:bg-emerald-100 cursor-pointer"
                              >
                                Scan
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditTrip(trip)}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-200 cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => requestDeleteTrip(trip)}
                              className="p-1.5 text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 cursor-pointer"
                              aria-label={`Delete trip ${trip.deliveryNo}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: ALL DIESEL LOGS */}
      {activeTab === 'diesel' && (
        <section className="bg-white border border-slate-200 border-b-4 border-b-slate-300 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.12)]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">All Diesel Account Logs</h2>
              <p className="text-xs text-slate-500">
                Create, edit (including settled entries), or delete diesel records across all drivers.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute start-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={dieselSearch}
                  onChange={(e) => setDieselSearch(e.target.value)}
                  placeholder="Station, route, ref..."
                  className="ps-8 pe-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl w-44 sm:w-52"
                />
              </div>
              <select
                value={driverFilterUid}
                onChange={(e) => setDriverFilterUid(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl"
              >
                <option value="all">All Drivers</option>
                {ownerUidOptions.map((uid) => (
                  <option key={uid} value={uid}>
                    {driverNameMap.get(uid)?.driverName || uid}
                  </option>
                ))}
              </select>
              <select
                value={dieselStatusFilter}
                onChange={(e) => setDieselStatusFilter(e.target.value as 'all' | DieselStatus)}
                className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl"
              >
                <option value="all">All Status</option>
                <option value="pending">Balance Due</option>
                <option value="settled">Settled</option>
              </select>
              <button
                type="button"
                onClick={openCreateDiesel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-gradient-to-b from-amber-500 to-amber-700 border-b-2 border-b-amber-900 rounded-xl hover:brightness-105 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Diesel
              </button>
            </div>
          </div>

          {filteredDiesel.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-300 rounded-xl">
              No diesel logs match your current filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                    <th className="py-2.5 pe-3">Date / Station</th>
                    <th className="py-2.5 px-3">Driver</th>
                    <th className="py-2.5 px-3">Total / Received</th>
                    <th className="py-2.5 px-3">Balance Due</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 ps-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDiesel.map((d) => {
                    const driver = driverNameMap.get(d.ownerId);
                    return (
                      <tr key={`${d.ownerId}_${d.id}`} className="hover:bg-slate-50/80">
                        <td className="py-3 pe-3">
                          <p className="font-semibold text-slate-900">{d.stationOrRoute}</p>
                          <p className="text-[11px] text-slate-500">
                            {d.date} {d.deliveryNo ? `· Ref #${d.deliveryNo}` : ''}
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-slate-800">{driver?.driverName || 'Driver'}</p>
                          <p className="text-[10px] font-mono text-slate-500">{d.ownerId.slice(0, 12)}...</p>
                        </td>
                        <td className="py-3 px-3 tabular-nums">
                          <p className="font-semibold text-slate-900">SAR {formatSAR(d.totalAmount)}</p>
                          <p className="text-[11px] text-emerald-700">Rec: SAR {formatSAR(d.receivedAmount)}</p>
                        </td>
                        <td className="py-3 px-3 tabular-nums font-bold text-amber-700">
                          SAR {formatSAR(d.remainingAmount)}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 text-[11px] font-bold rounded-md ${
                              d.status === 'settled'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {d.status === 'settled' ? 'SETTLED' : 'BALANCE DUE'}
                          </span>
                        </td>
                        <td className="py-3 ps-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditDiesel(d)}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-200 cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => requestDeleteDiesel(d)}
                              className="p-1.5 text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 cursor-pointer"
                              aria-label="Delete diesel log"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 5: WEBSITE PAGES CMS */}
      {activeTab === 'pages' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside className="lg:col-span-4 bg-white border border-slate-200 border-b-4 border-b-slate-300 rounded-2xl p-4 space-y-2 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.12)]">
            <h2 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
              Select Website Page to Edit
            </h2>
            {ALL_INFO_PAGE_KEYS.map((key) => {
              const active = selectedCmsPage === key;
              const isCustomized = Boolean(pageOverrides[key]);
              const isHidden = configDraft.hiddenFooterPages.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedCmsPage(key)}
                  className={`w-full text-start px-3.5 py-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                    active
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-xs sm:text-sm">{PAGE_LABELS[key]}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isCustomized && (
                      <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-sky-100 text-sky-800 rounded">
                        Edited
                      </span>
                    )}
                    {isHidden && (
                      <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-rose-100 text-rose-800 rounded">
                        Hidden
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </aside>

          <form
            onSubmit={(e) => void handleSaveCmsPage(e)}
            className="lg:col-span-8 bg-white border border-slate-200 border-b-4 border-b-slate-300 rounded-2xl p-5 space-y-4 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.12)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Editing: {PAGE_LABELS[selectedCmsPage]}
                </h2>
                <p className="text-xs text-slate-500">
                  Leave Body Text empty to keep the built-in structured page layout while updating title/subtitle, or enter custom text to replace the page body live.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetCmsPage}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reset to Default
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Page Title
                </label>
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_BOUNDS.pageTitleMaxLength}
                  value={pageDraft.title}
                  onChange={(e) => setPageDraft((p) => ({ ...p, title: e.target.value }))}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Top Card Badge / Effective Date
                </label>
                <input
                  type="text"
                  maxLength={VALIDATION_BOUNDS.pageBadgeMaxLength}
                  value={pageDraft.badgeText}
                  onChange={(e) => setPageDraft((p) => ({ ...p, badgeText: e.target.value }))}
                  placeholder="e.g. Updated: December 2026"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Page Subtitle
              </label>
              <input
                type="text"
                maxLength={VALIDATION_BOUNDS.pageSubtitleMaxLength}
                value={pageDraft.subtitle}
                onChange={(e) => setPageDraft((p) => ({ ...p, subtitle: e.target.value }))}
                placeholder="Optional custom subtitle..."
                className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Custom Page Content (Separate paragraphs with a blank line)
              </label>
              <textarea
                rows={8}
                maxLength={VALIDATION_BOUNDS.pageBodyMaxLength}
                value={pageDraft.bodyText}
                onChange={(e) => setPageDraft((p) => ({ ...p, bodyText: e.target.value }))}
                placeholder="Write custom page content here, or leave blank to use default structured content..."
                className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl resize-y"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pageDraft.isHidden}
                  onChange={(e) => setPageDraft((p) => ({ ...p, isHidden: e.target.checked }))}
                  className="w-4 h-4 accent-rose-700"
                />
                Hide this page link from the public footer
              </label>

              <button
                type="submit"
                disabled={savingPage}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-b from-emerald-500 to-emerald-700 border-b-3 border-b-emerald-900 rounded-xl hover:brightness-105 cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {savingPage ? 'Publishing...' : 'Publish Page Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 6: SITE BRANDING & ADMIN ACCESS */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void saveGlobalConfig(configDraft);
            }}
            className="lg:col-span-7 bg-white border border-slate-200 border-b-4 border-b-slate-300 rounded-2xl p-5 space-y-4 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.12)]"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-emerald-700" />
                <h2 className="text-base font-bold text-slate-900">Website Branding &amp; Footer</h2>
              </div>
              <button
                type="button"
                onClick={() => void saveGlobalConfig({ ...DEFAULT_SITE_CONFIG, updatedBy: adminUid })}
                className="text-xs font-semibold text-slate-600 hover:text-rose-700 cursor-pointer"
              >
                Restore Defaults
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Website Brand Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_BOUNDS.appBrandMaxLength}
                  value={configDraft.appBrand}
                  onChange={(e) => setConfigDraft((p) => ({ ...p, appBrand: e.target.value }))}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Support Email
                </label>
                <input
                  type="email"
                  maxLength={VALIDATION_BOUNDS.supportEmailMaxLength}
                  value={configDraft.supportEmail}
                  onChange={(e) => setConfigDraft((p) => ({ ...p, supportEmail: e.target.value }))}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Header Subtitle
              </label>
              <input
                type="text"
                maxLength={VALIDATION_BOUNDS.appSubtitleMaxLength}
                value={configDraft.appSubtitle}
                onChange={(e) => setConfigDraft((p) => ({ ...p, appSubtitle: e.target.value }))}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Footer Copyright Prefix
                </label>
                <input
                  type="text"
                  maxLength={VALIDATION_BOUNDS.footerCopyrightPrefixMaxLength}
                  value={configDraft.footerCopyrightPrefix}
                  onChange={(e) =>
                    setConfigDraft((p) => ({ ...p, footerCopyrightPrefix: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Footer Domain Link Label
                </label>
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_BOUNDS.footerDomainLabelMaxLength}
                  value={configDraft.footerDomainLabel}
                  onChange={(e) =>
                    setConfigDraft((p) => ({ ...p, footerDomainLabel: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingConfig}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-b from-emerald-500 to-emerald-700 border-b-3 border-b-emerald-900 rounded-xl hover:brightness-105 cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {savingConfig ? 'Saving...' : 'Save Branding'}
              </button>
            </div>
          </form>

          {/* Admin Access Manager */}
          <section className="lg:col-span-5 bg-white border border-slate-200 border-b-4 border-b-slate-300 rounded-2xl p-5 space-y-4 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.12)]">
            <div className="pb-3 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Admin Access Control</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Root Admin (<span className="font-mono">{ADMIN_BOOTSTRAP_EMAIL}</span>) is always authorized. Add or revoke secondary admin UIDs below.
              </p>
            </div>

            <div className="space-y-2">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-emerald-950 truncate">{ADMIN_BOOTSTRAP_EMAIL}</p>
                  <p className="text-[10px] font-mono text-emerald-800">SUPERADMIN (ROOT)</p>
                </div>
                <Check className="w-4 h-4 text-emerald-700 shrink-0" />
              </div>

              {adminUsers.map((adm) => (
                <div
                  key={adm.uid}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{adm.email}</p>
                    <p className="text-[10px] font-mono text-slate-500 truncate">{adm.uid}</p>
                  </div>
                  {adm.uid !== adminUid && adm.email.toLowerCase() !== ADMIN_BOOTSTRAP_EMAIL && (
                    <button
                      type="button"
                      onClick={() => requestRemoveAdmin(adm)}
                      className="p-1.5 text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <form onSubmit={(e) => void handleAddAdmin(e)} className="pt-3 border-t border-slate-100 space-y-2.5">
              <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5 text-emerald-700" />
                Grant Admin Role
              </p>
              <input
                type="text"
                required
                value={newAdminUid}
                onChange={(e) => setNewAdminUid(e.target.value)}
                placeholder="Firebase User UID (copy from Drivers tab)"
                className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-xl"
              />
              <input
                type="email"
                required
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="Admin Google Email"
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl"
              />
              <button
                type="submit"
                disabled={savingAdmin}
                className="w-full py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl cursor-pointer disabled:opacity-60"
              >
                {savingAdmin ? 'Adding...' : 'Add Admin'}
              </button>
            </form>
          </section>

          {/* Google Ads & AdSense Management */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void saveGlobalConfig(configDraft);
            }}
            className="lg:col-span-12 bg-white border border-slate-200 border-b-4 border-b-sky-600 rounded-2xl p-5 space-y-4 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.12)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center shrink-0">
                  <Megaphone className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Google Ads &amp; AdSense Placements
                  </h2>
                  <p className="text-xs text-slate-500">
                    Connect your Google AdSense Publisher ID and control ad spaces across desktop &amp; mobile.
                  </p>
                </div>
              </div>
              <button
                type="submit"
                disabled={savingConfig}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-b from-sky-600 to-sky-800 border-b-3 border-b-sky-950 rounded-xl hover:brightness-105 cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {savingConfig ? 'Saving...' : 'Save Google Ads'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100/70">
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Enable Google Ads</span>
                  <span className="text-[11px] text-slate-500">Master switch for all placements</span>
                </div>
                <input
                  type="checkbox"
                  checked={configDraft.adsEnabled}
                  onChange={(e) =>
                    setConfigDraft((p) => ({ ...p, adsEnabled: e.target.checked }))
                  }
                  className="w-4 h-4 accent-sky-700 cursor-pointer shrink-0"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100/70">
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Show Reserved Ad Spaces</span>
                  <span className="text-[11px] text-slate-500">Display placeholder boxes until Slot IDs are added</span>
                </div>
                <input
                  type="checkbox"
                  checked={configDraft.adsShowPlaceholders}
                  onChange={(e) =>
                    setConfigDraft((p) => ({ ...p, adsShowPlaceholders: e.target.checked }))
                  }
                  className="w-4 h-4 accent-sky-700 cursor-pointer shrink-0"
                />
              </label>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  AdSense Publisher ID (ca-pub-...)
                </label>
                <input
                  type="text"
                  maxLength={VALIDATION_BOUNDS.adsenseClientIdMaxLength}
                  value={configDraft.adsenseClientId}
                  onChange={(e) =>
                    setConfigDraft((p) => ({ ...p, adsenseClientId: e.target.value }))
                  }
                  placeholder="ca-pub-1234567890123456"
                  className="w-full px-3 py-2 text-xs sm:text-sm font-mono bg-white border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              {(
                [
                  {
                    toggleKey: 'adTopEnabled',
                    slotKey: 'adSlotTopId',
                    title: 'Top Workspace Banner',
                    hint: 'Below header navigation',
                  },
                  {
                    toggleKey: 'adLedgerEnabled',
                    slotKey: 'adSlotLedgerId',
                    title: 'Trips & Diesel Ledger Banner',
                    hint: 'Between KPIs and table',
                  },
                  {
                    toggleKey: 'adPublicEnabled',
                    slotKey: 'adSlotPublicId',
                    title: 'Public & Login Page Banner',
                    hint: 'Landing & info pages',
                  },
                  {
                    toggleKey: 'adFooterEnabled',
                    slotKey: 'adSlotFooterId',
                    title: 'Above-Footer Leaderboard',
                    hint: 'Bottom leaderboard strip',
                  },
                ] as const
              ).map((slot) => (
                <div
                  key={slot.slotKey}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                >
                  <label className="flex items-start justify-between gap-2 cursor-pointer">
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-slate-900 block truncate">
                        {slot.title}
                      </span>
                      <span className="text-[11px] text-slate-500 block">{slot.hint}</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(configDraft[slot.toggleKey])}
                      onChange={(e) =>
                        setConfigDraft((p) => ({ ...p, [slot.toggleKey]: e.target.checked }))
                      }
                      className="w-4 h-4 accent-sky-700 cursor-pointer shrink-0 mt-0.5"
                    />
                  </label>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Ad Unit Slot ID (Digits)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={VALIDATION_BOUNDS.adSlotIdMaxLength}
                      value={configDraft[slot.slotKey]}
                      onChange={(e) =>
                        setConfigDraft((p) => ({ ...p, [slot.slotKey]: e.target.value }))
                      }
                      placeholder="e.g. 9876543210"
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              ))}
            </div>
          </form>
        </div>
      )}

      {/* EDIT DRIVER MODAL */}
      {editingDriver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={(e) => void handleSaveDriver(e)}
            className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Edit Driver Profile</h3>
              <button
                type="button"
                onClick={() => setEditingDriver(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] font-mono text-slate-500">UID: {editingDriver.uid}</p>
            <input
              type="text"
              required
              maxLength={VALIDATION_BOUNDS.driverNameMaxLength}
              value={driverDraft.driverName}
              onChange={(e) => setDriverDraft((p) => ({ ...p, driverName: e.target.value }))}
              placeholder="Driver Name"
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              maxLength={VALIDATION_BOUNDS.truckPlateMaxLength}
              value={driverDraft.truckPlate}
              onChange={(e) => setDriverDraft((p) => ({ ...p, truckPlate: e.target.value }))}
              placeholder="Truck Plate"
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              maxLength={VALIDATION_BOUNDS.transportCompanyMaxLength}
              value={driverDraft.transportCompany}
              onChange={(e) => setDriverDraft((p) => ({ ...p, transportCompany: e.target.value }))}
              placeholder="Transport Company"
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              maxLength={VALIDATION_BOUNDS.phoneMaxLength}
              value={driverDraft.phone}
              onChange={(e) => setDriverDraft((p) => ({ ...p, phone: e.target.value }))}
              placeholder="Phone"
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              maxLength={VALIDATION_BOUNDS.fleetTitleMaxLength}
              value={driverDraft.fleetTitle}
              onChange={(e) => setDriverDraft((p) => ({ ...p, fleetTitle: e.target.value }))}
              placeholder="Fleet Banner Title"
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingDriver(null)}
                className="px-4 py-2 text-xs font-semibold bg-slate-100 text-slate-700 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingDriver}
                className="px-4 py-2 text-xs font-bold bg-emerald-700 text-white rounded-xl hover:bg-emerald-800 cursor-pointer"
              >
                {savingDriver ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CREATE / EDIT TRIP MODAL */}
      {tripModalState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <form
            onSubmit={(e) => void handleSaveTripAdmin(e)}
            className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-2xl my-auto"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                {tripModalState.mode === 'create' ? 'Create Trip (Admin)' : `Edit Trip #${tripModalState.deliveryNo}`}
              </h3>
              <button
                type="button"
                onClick={() => setTripModalState(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {tripModalState.mode === 'create' && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Driver Account (Owner)
                </label>
                <select
                  value={tripModalState.ownerId}
                  onChange={(e) =>
                    setTripModalState((s) => (s ? { ...s, ownerId: e.target.value } : s))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                >
                  {ownerUidOptions.map((uid) => (
                    <option key={uid} value={uid}>
                      {driverNameMap.get(uid)?.driverName || uid} ({uid.slice(0, 10)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Date of Loading
                </label>
                <input
                  type="date"
                  required
                  value={tripModalState.date}
                  onChange={(e) => setTripModalState((s) => (s ? { ...s, date: e.target.value } : s))}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Date of Unloading
                </label>
                <input
                  type="date"
                  value={tripModalState.offLoadingDate}
                  onChange={(e) =>
                    setTripModalState((s) => (s ? { ...s, offLoadingDate: e.target.value } : s))
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Delivery #
                </label>
                <input
                  type="text"
                  required
                  value={tripModalState.deliveryNo}
                  onChange={(e) =>
                    setTripModalState((s) => (s ? { ...s, deliveryNo: e.target.value } : s))
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Trip Type
                </label>
                <select
                  value={tripModalState.tripScope}
                  onChange={(e) =>
                    setTripModalState((s) =>
                      s ? { ...s, tripScope: e.target.value as TripScope } : s
                    )
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
                >
                  <option value="local">Local (KSA)</option>
                  <option value="international">International</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">From</label>
                <input
                  type="text"
                  required
                  value={tripModalState.tripFrom}
                  onChange={(e) =>
                    setTripModalState((s) => (s ? { ...s, tripFrom: e.target.value } : s))
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">To</label>
                <input
                  type="text"
                  required
                  value={tripModalState.tripTo}
                  onChange={(e) =>
                    setTripModalState((s) => (s ? { ...s, tripTo: e.target.value } : s))
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Trip Amount (SAR)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={tripModalState.tripAmount}
                  onChange={(e) =>
                    setTripModalState((s) => (s ? { ...s, tripAmount: e.target.value } : s))
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Received (SAR)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={tripModalState.amountReceived}
                  onChange={(e) =>
                    setTripModalState((s) => (s ? { ...s, amountReceived: e.target.value } : s))
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Status
                </label>
                <select
                  value={tripModalState.paymentStatus}
                  onChange={(e) =>
                    setTripModalState((s) =>
                      s ? { ...s, paymentStatus: e.target.value as PaymentStatus } : s
                    )
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
                >
                  <option value="unpaid">Unpaid</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Mokhalpha Details
                </label>
                <input
                  type="text"
                  value={tripModalState.mokhalphaDetails}
                  onChange={(e) =>
                    setTripModalState((s) => (s ? { ...s, mokhalphaDetails: e.target.value } : s))
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Fine Amount (SAR)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={tripModalState.mokhalphaAmount}
                  onChange={(e) =>
                    setTripModalState((s) => (s ? { ...s, mokhalphaAmount: e.target.value } : s))
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tripModalState.deliveryNoteHandedOver}
                  onChange={(e) =>
                    setTripModalState((s) =>
                      s ? { ...s, deliveryNoteHandedOver: e.target.checked } : s
                    )
                  }
                  className="w-4 h-4 accent-emerald-700"
                />
                Delivery Note Handed Over
              </label>
              {tripModalState.deliveryNoteHandedOver && (
                <input
                  type="date"
                  value={tripModalState.handoverDate}
                  onChange={(e) =>
                    setTripModalState((s) => (s ? { ...s, handoverDate: e.target.value } : s))
                  }
                  className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg"
                />
              )}
            </div>

            <textarea
              rows={2}
              value={tripModalState.notes}
              onChange={(e) => setTripModalState((s) => (s ? { ...s, notes: e.target.value } : s))}
              placeholder="Admin notes..."
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTripModalState(null)}
                className="px-4 py-2 text-xs font-semibold bg-slate-100 text-slate-700 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingTrip}
                className="px-4 py-2 text-xs font-bold bg-emerald-700 text-white rounded-xl hover:bg-emerald-800 cursor-pointer"
              >
                {savingTrip ? 'Saving...' : 'Save Trip'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CREATE / EDIT DIESEL MODAL */}
      {dieselModalState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <form
            onSubmit={(e) => void handleSaveDieselAdmin(e)}
            className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-2xl my-auto"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                {dieselModalState.mode === 'create' ? 'Create Diesel Entry (Admin)' : 'Edit Diesel Entry'}
              </h3>
              <button
                type="button"
                onClick={() => setDieselModalState(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {dieselModalState.mode === 'create' && (
              <select
                value={dieselModalState.ownerId}
                onChange={(e) =>
                  setDieselModalState((s) => (s ? { ...s, ownerId: e.target.value } : s))
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
              >
                {ownerUidOptions.map((uid) => (
                  <option key={uid} value={uid}>
                    {driverNameMap.get(uid)?.driverName || uid} ({uid.slice(0, 10)})
                  </option>
                ))}
              </select>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="date"
                required
                value={dieselModalState.date}
                onChange={(e) =>
                  setDieselModalState((s) => (s ? { ...s, date: e.target.value } : s))
                }
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
              />
              <input
                type="text"
                required
                value={dieselModalState.stationOrRoute}
                onChange={(e) =>
                  setDieselModalState((s) => (s ? { ...s, stationOrRoute: e.target.value } : s))
                }
                placeholder="Station or Route"
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <input
                type="number"
                min={0}
                step="0.01"
                value={dieselModalState.totalAmount}
                onChange={(e) =>
                  setDieselModalState((s) => (s ? { ...s, totalAmount: e.target.value } : s))
                }
                placeholder="Total SAR"
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
              />
              <input
                type="number"
                min={0}
                step="0.01"
                value={dieselModalState.receivedAmount}
                onChange={(e) =>
                  setDieselModalState((s) => (s ? { ...s, receivedAmount: e.target.value } : s))
                }
                placeholder="Received SAR"
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
              />
              <select
                value={dieselModalState.status}
                onChange={(e) =>
                  setDieselModalState((s) =>
                    s ? { ...s, status: e.target.value as DieselStatus } : s
                  )
                }
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
              >
                <option value="pending">Pending</option>
                <option value="settled">Settled</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <input
                type="number"
                min={0}
                step="0.01"
                value={dieselModalState.totalLiters}
                onChange={(e) =>
                  setDieselModalState((s) => (s ? { ...s, totalLiters: e.target.value } : s))
                }
                placeholder="Total Liters"
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
              />
              <input
                type="number"
                min={0}
                step="0.01"
                value={dieselModalState.receivedLiters}
                onChange={(e) =>
                  setDieselModalState((s) => (s ? { ...s, receivedLiters: e.target.value } : s))
                }
                placeholder="Received Liters"
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
              />
              <select
                value={dieselModalState.paymentMethod}
                onChange={(e) =>
                  setDieselModalState((s) =>
                    s ? { ...s, paymentMethod: e.target.value as DieselPaymentMethod } : s
                  )
                }
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
              >
                <option value="company_pump">Company Pump</option>
                <option value="cash">Cash</option>
                <option value="card">Fuel Card</option>
                <option value="pocket">Driver Pocket</option>
              </select>
            </div>

            <textarea
              rows={2}
              value={dieselModalState.notes}
              onChange={(e) =>
                setDieselModalState((s) => (s ? { ...s, notes: e.target.value } : s))
              }
              placeholder="Notes..."
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDieselModalState(null)}
                className="px-4 py-2 text-xs font-semibold bg-slate-100 text-slate-700 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingDiesel}
                className="px-4 py-2 text-xs font-bold bg-amber-600 text-white rounded-xl hover:bg-amber-700 cursor-pointer"
              >
                {savingDiesel ? 'Saving...' : 'Save Diesel'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SCAN VIEWER MODAL */}
      {scanViewer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="w-full max-w-2xl bg-white rounded-2xl overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
              <span className="text-xs font-bold">Scan Attachment — #{scanViewer.deliveryNo}</span>
              <button
                type="button"
                onClick={() => setScanViewer(null)}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 max-h-[75vh] overflow-auto flex items-center justify-center bg-slate-100">
              {scanViewer.mimeType === 'application/pdf' ? (
                <p className="text-xs text-slate-600">
                  PDF attachment stored ({Math.round(scanViewer.dataUrl.length / 1024)} KB).
                </p>
              ) : (
                <img
                  src={scanViewer.dataUrl}
                  alt={`Scan ${scanViewer.deliveryNo}`}
                  className="max-w-full rounded-lg border border-slate-300"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-rose-100 text-rose-700 rounded-xl shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{confirmDelete.title}</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {confirmDelete.detail}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={deletingBusy}
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-xs font-semibold bg-slate-100 text-slate-700 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingBusy}
                onClick={() => void runConfirmedDelete()}
                className="px-4 py-2 text-xs font-bold bg-rose-600 text-white rounded-xl hover:bg-rose-700 cursor-pointer disabled:opacity-60"
              >
                {deletingBusy ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
