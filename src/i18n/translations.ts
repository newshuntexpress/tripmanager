export type AppLanguage = 'en' | 'ar' | 'ur' | 'hi';

export interface LanguageOption {
  code: AppLanguage;
  englishName: string;
  nativeName: string;
  shortLabel: string;
  dir: 'ltr' | 'rtl';
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', englishName: 'English', nativeName: 'English', shortLabel: 'EN', dir: 'ltr' },
  { code: 'ar', englishName: 'Arabic', nativeName: 'العربية', shortLabel: 'AR', dir: 'rtl' },
  { code: 'ur', englishName: 'Urdu', nativeName: 'اردو', shortLabel: 'UR', dir: 'rtl' },
  { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', shortLabel: 'HI', dir: 'ltr' },
];

export interface TranslationStrings {
  appBrand: string;
  appSubtitle: string;
  loadingWorkspace: string;
  signInWithGoogle: string;
  connecting: string;
  signInHeading: string;
  signInDesc: string;
  continueGoogle: string;
  openingGoogle: string;
  startGuest: string;
  ksaTransportTag: string;
  privateCloudDesc: string;
  languageLabel: string;
  languageDesc: string;

  // Navigation
  navTripsLedger: string;
  navDieselHisab: string;
  navMokhalphaLog: string;
  navReportsExport: string;
  navSettings: string;
  navSettingsProfile: string;
  navAboutUs: string;
  navContactUs: string;
  navPrivacyPolicy: string;
  navDisclaimer: string;
  navTerms: string;
  navSitemap: string;
  backToHomeBtn: string;
  allPages: string;
  scanAndLogTrip: string;

  // Header & Identity
  transportDeptNotSet: string;
  noPlate: string;
  cloudSynced: string;
  cloudLocal: string;
  signInForCloud: string;
  switchBtn: string;
  signOutBtn: string;
  signInBtn: string;
  exitBtn: string;

  // Main Ledger / Mokhalpha Workspace
  tripsHeading: string;
  tripsSubheading: string;
  mokhalphaHeading: string;
  mokhalphaSubheading: string;
  exportJpeg: string;
  exportPdf: string;
  share: string;
  totalTripValue: string;
  amountReceived: string;
  remainingDept: string;
  pendingCollection: string;
  mokhalphaFines: string;
  loggedViolations: string;
  searchPlaceholder: string;
  filterAll: string;
  filterPaid: string;
  filterUnpaid: string;
  scopeAll: string;
  scopeLocal: string;
  scopeInternational: string;
  noTripsYet: string;
  noMatchingRecords: string;
  emptyTripsHint: string;
  emptyFilterHint: string;
  colDate: string;
  colOffLoadingDate: string;
  colHandover: string;
  colDeliveryNo: string;
  colRoute: string;
  colScope: string;
  colTripAmt: string;
  colReceived: string;
  colRemaining: string;
  colMokhalpha: string;
  colStatus: string;
  colAttachment: string;
  colActions: string;
  statusPaid: string;
  statusUnpaid: string;
  btnScan: string;
  btnMarkPaid: string;
  attachmentPdf: string;
  attachmentScan: string;
  attachmentLoading: string;
  tapToViewAttachment: string;
  tripCountWord: string;
  paidTotalWord: string;
  tripAmtShort: string;
  receivedShort: string;
  remainingShort: string;

  // Scanner Modal & CamScanner
  modalNewTitle: string;
  modalEditTitle: string;
  modalSubtitle: string;
  camScannerHeading: string;
  btnCleanHd: string;
  btnCrop: string;
  btnSecondPage: string;
  camHdTitle: string;
  camHdDesc: string;
  openCamera: string;
  rescanCamera: string;
  uploadPhoto: string;
  cancelCamera: string;
  captureDocument: string;
  captureSecondPage: string;
  autoFillBtn: string;
  autoCategorizingBtn: string;
  aiAnalyzingBanner: string;
  aiFilledTag: string;
  lockedPaidBanner: string;
  unlockTripBtn: string;
  unlockingBtn: string;
  fieldDate: string;
  fieldOffLoadingDate: string;
  fieldDeliveryNo: string;
  fieldTripFrom: string;
  fieldTripTo: string;
  fieldTripScope: string;
  tripScopeLocalHint: string;
  tripScopeInternationalHint: string;
  fieldTripAmount: string;
  fieldAmountReceived: string;
  fieldRemainingDept: string;
  paymentStatusLabel: string;
  paymentStatusHint: string;
  fieldMokhalphaDetails: string;
  fieldMokhalphaAmount: string;
  fieldNotes: string;
  remainingToCollect: string;
  btnCancel: string;
  btnSaveChanges: string;
  btnSaveTripScan: string;
  btnSaving: string;

  // CamScanner Editor Steps
  stepCropTitle: string;
  stepEnhanceTitle: string;
  btnAuto: string;
  btnAll: string;
  btnCompare: string;
  btnCleanShadows: string;
  btnTune: string;
  btnErase: string;
  btnMark: string;
  btnNextEnhance: string;
  btnSaveA4Scan: string;
  cleaningWait: string;
  resetDefaults: string;
  sharpnessLabel: string;
  brightnessLabel: string;
  contrastLabel: string;
  denoiseLabel: string;

  // Trip Detail Drawer
  tripAmountLabel: string;
  settlementStatusLabel: string;
  paidSettled: string;
  unpaidDue: string;
  paymentCollectionHeading: string;
  reopenUnpaid: string;
  updateReceivedBtn: string;
  markFullPaidBtn: string;
  paidLockNote: string;
  mokhalphaDetailsHeading: string;
  dispatchNotesHeading: string;
  scannedDocHeading: string;
  downloadA4Jpeg: string;
  downloadPdfDoc: string;
  convertToHdScan: string;
  loadingScanText: string;
  noScanAttached: string;
  confirmDeleteQuestion: string;
  confirmDeleteBtn: string;
  deletingBtn: string;
  deleteBtn: string;
  editTripBtn: string;

  // Reports View
  reportsHeading: string;
  reportsSubheading: string;
  allTripsTab: string;
  paidOnlyTab: string;
  unpaidOnlyTab: string;
  fromDate: string;
  toDate: string;
  includeScansPdf: string;
  downloadJpegReport: string;
  downloadPdfReport: string;
  shareReport: string;
  sendWhatsApp: string;
  copyText: string;
  copiedText: string;
  statementPreview: string;
  noMatchingReports: string;
  settledTripsCount: string;
  unpaidTripsCount: string;
  includedBreakdown: string;

  // Settings View
  settingsHeading: string;
  settingsSubheading: string;
  sectionBannerTitle: string;
  sectionBannerDesc: string;
  uploadOwnImage: string;
  deleteImage: string;
  fleetBannerNameLabel: string;
  btnReset: string;
  btnDeleteName: string;
  sectionScrollingTruckTitle: string;
  sectionScrollingTruckDesc: string;
  default3dTruckActive: string;
  uploadScrollingTruckBtn: string;
  resetDefault3dTruckBtn: string;
  sectionDriverTitle: string;
  sectionDriverDesc: string;
  uploadDriverPhoto: string;
  deletePhoto: string;
  driverNameLabel: string;
  truckPlateLabel: string;
  transportCompanyLabel: string;
  mobileNumberLabel: string;
  saveSettingsBtn: string;
  sectionCloudTitle: string;
  sectionCloudDesc: string;
  switchGoogleAccountBtn: string;
  exitLocalSessionBtn: string;
  uploadingText: string;
  settingsLockedTitle: string;
  settingsLockedDesc: string;
  settingsEditingTitle: string;
  settingsEditingDesc: string;
  btnEditSettings: string;
  btnDeleteSettings: string;
  confirmDeleteSettingsQuestion: string;
  settingsDeletedNotice: string;
  settingsSavedLockedNotice: string;
  lockedBadge: string;
  readySaveNotice: string;

  // Profile Modal
  profileModalTitle: string;
  saveProfileBtn: string;

  // Mobile App / PWA
  installAppBtn: string;
  installMobileAppTitle: string;
  installMobileAppDesc: string;
  mobileAppInstalledBadge: string;
  openInstallGuideBtn: string;
  offlineBannerText: string;
  tabTrips: string;
  tabFines: string;
  tabScan: string;
  tabReports: string;
  tabSettings: string;

  // Biometric Authentication (WebAuthn FaceID / Fingerprint)
  biometricHeading: string;
  biometricSetupDesc: string;
  biometricReadyDesc: string;
  biometricSignInBtn: string;
  biometricUnlockBtn: string;
  biometricSetupBtn: string;
  biometricRegisteringBtn: string;
  biometricVerifyingBtn: string;
  biometricVerifiedBadge: string;
  biometricLockBtn: string;
  biometricLockedTitle: string;
  biometricLockedSubtitle: string;
  biometricNotSupported: string;
  biometricIframeNotice: string;
  biometricSectionTitle: string;
  biometricSectionDesc: string;
  biometricEnrolledLabel: string;
  biometricNotEnrolledLabel: string;
  biometricRequireOnOpenLabel: string;
  biometricRequireOnOpenDesc: string;
  biometricAddPasskeyBtn: string;
  biometricRemovePasskeyBtn: string;
  biometricLastUsedLabel: string;
  biometricDriverNamePlaceholder: string;
  biometricOrDivider: string;
  biometricCloudReconnectBtn: string;

  // Delivery Note Handover & Bulk Transport Dept Actions
  handoverDone: string;
  handoverPending: string;
  markHandoverLabel: string;
  markHandoverHint: string;
  handoverDateLabel: string;
  bulkHandoverBtn: string;
  bulkClearHandoverBtn: string;
  bulkSelectAll: string;
  bulkSelectPending: string;
  bulkClearSelection: string;
  selectedCountWord: string;
  handoverSavedNotice: string;
  statementHandoverHint: string;
  handedCountLabel: string;
  dnHandoverShort: string;

  // Diesel Hisab (Fuel Accounting Ledger)
  tabDiesel: string;
  dieselHeading: string;
  dieselSubheading: string;
  addDieselBtn: string;
  editDieselTitle: string;
  newDieselTitle: string;
  dieselModalSubtitle: string;
  dieselTotalCardLabel: string;
  dieselReceivedCardLabel: string;
  dieselRemainingCardLabel: string;
  dieselLitersCardLabel: string;
  dieselTotalSub: string;
  dieselReceivedSub: string;
  dieselRemainingSub: string;
  dieselLitersSub: string;
  dieselSearchPlaceholder: string;
  dieselFilterAll: string;
  dieselFilterPending: string;
  dieselFilterSettled: string;
  dieselEmptyTitle: string;
  dieselEmptyHint: string;
  dieselColDate: string;
  dieselColStation: string;
  dieselColTripRef: string;
  dieselColMethod: string;
  dieselColTotal: string;
  dieselColReceived: string;
  dieselColRemaining: string;
  dieselColLiters: string;
  dieselColStatus: string;
  dieselColActions: string;
  dieselStatusPending: string;
  dieselStatusSettled: string;
  dieselMethodCompanyPump: string;
  dieselMethodCash: string;
  dieselMethodCard: string;
  dieselMethodPocket: string;
  dieselFieldDate: string;
  dieselFieldStation: string;
  dieselFieldStationPlaceholder: string;
  dieselFieldDeliveryNo: string;
  dieselFieldDeliveryPlaceholder: string;
  dieselFieldMethod: string;
  dieselFieldTotalAmount: string;
  dieselFieldReceivedAmount: string;
  dieselFieldRemainingAmount: string;
  dieselFieldTotalLiters: string;
  dieselFieldReceivedLiters: string;
  dieselFieldOdometer: string;
  dieselFieldStatus: string;
  dieselFieldNotes: string;
  dieselFieldNotesPlaceholder: string;
  dieselSaveBtn: string;
  dieselUpdateBtn: string;
  dieselMarkFullBtn: string;
  dieselReceiveMoreBtn: string;
  dieselReopenBtn: string;
  dieselLockedNotice: string;
  dieselAddPartialLabel: string;
  dieselQuickAddAmount: string;
  dieselQuickAddLiters: string;
  dieselApplyReceiveBtn: string;
  dieselExportJpeg: string;
  dieselExportPdf: string;
  dieselShareBtn: string;
  dieselWhatsAppBtn: string;
  dieselSavedNotice: string;
  dieselDeletedNotice: string;
  dieselNoMatchHint: string;
  dieselLitersShort: string;
  addManualDieselBtn: string;
  dieselAutoUpdateTitle: string;
  dieselAutoUpdateDesc: string;
  dieselAutoEnabledLabel: string;
  dieselAutoLocalSar: string;
  dieselAutoLocalLiters: string;
  dieselAutoIntlSar: string;
  dieselAutoIntlLiters: string;
  dieselAutoDefaultMode: string;
  dieselSyncTripsBtn: string;
  dieselSyncingBtn: string;
  dieselSourceAll: string;
  dieselSourceAuto: string;
  dieselSourceManual: string;
  dieselSourceAutoTag: string;
  dieselSourceManualTag: string;
  dieselQuickReceiveBtn: string;
  dieselScanReceiptBtn: string;
  dieselScanningReceiptBtn: string;
  dieselReceiptFilledNotice: string;
  tripDieselSectionTitle: string;
  tripDieselAutoHint: string;
  tripDieselAmountLabel: string;
  tripDieselLitersLabel: string;
  dieselQuickCardTitle: string;
  dieselOpenSectionBtn: string;

  // Unified Trip + Diesel Ledger & Entry
  colDieselHisab: string;
  colCombinedStatus: string;
  filterDieselPending: string;
  filterDieselSettled: string;
  dieselNotAdded: string;
  addDieselForTripBtn: string;
  settleDieselQuickBtn: string;
  tripLabelShort: string;
  dieselLabelShort: string;
  tripDieselStationLabel: string;
  tripDieselReceivedLabel: string;
  tripDieselReceivedLitersLabel: string;
  tripDieselRemainingLabel: string;
  drawerDieselHeading: string;
  drawerNoDieselDesc: string;
}

export const TRANSLATIONS: Record<AppLanguage, TranslationStrings> = {
  en: {
    appBrand: 'My Fleet Manager',
    appSubtitle: 'Saudi Freight Document Scan & Payment Ledger',
    loadingWorkspace: 'Loading account workspace...',
    signInWithGoogle: 'Sign in with Google',
    connecting: 'Connecting...',
    signInHeading: 'Sign in to Your Driver Account',
    signInDesc:
      'Every Google account opens a separate, private transport ledger with its own A4 document scans, trip balances, mokhalpha records, and cloud backup.',
    continueGoogle: 'Continue with Google Account',
    openingGoogle: 'Opening Google Sign-In...',
    startGuest: 'Start Fresh Local Session (No Cloud Backup)',
    ksaTransportTag: 'KSA TRANSPORT LOGISTICS',
    privateCloudDesc: 'Private cloud account for every driver',
    languageLabel: 'App Language',
    languageDesc: 'Choose your preferred language (English, Arabic, Urdu, or Hindi).',

    navTripsLedger: 'Trips Ledger',
    navDieselHisab: 'Diesel Ledger',
    navMokhalphaLog: 'Mokhalpha Log',
    navReportsExport: 'Reports & Export',
    navSettings: 'Settings',
    navSettingsProfile: 'Settings & Profile',
    navAboutUs: 'About Us',
    navContactUs: 'Contact Us',
    navPrivacyPolicy: 'Privacy Policy',
    navDisclaimer: 'Disclaimer',
    navTerms: 'Terms & Conditions',
    navSitemap: 'Sitemap',
    backToHomeBtn: 'Back',
    allPages: 'All Pages',
    scanAndLogTrip: 'Scan & Log Trip',

    transportDeptNotSet: 'Transport Dept. Not Set',
    noPlate: 'No Plate',
    cloudSynced: 'Cloud · Synced',
    cloudLocal: 'Cloud · Local',
    signInForCloud: 'Sign in for cloud backup',
    switchBtn: 'Switch',
    signOutBtn: 'Sign Out',
    signInBtn: 'Sign in',
    exitBtn: 'Exit',

    tripsHeading: 'Transport Trips & Payment Ledger',
    tripsSubheading:
      'Track delivery numbers, Saudi routes, received amounts, and transport department balances.',
    mokhalphaHeading: 'Mokhalpha Violations Log',
    mokhalphaSubheading: 'Track traffic and transport violations alongside trip settlements.',
    exportJpeg: 'Export JPEG',
    exportPdf: 'Export PDF',
    share: 'Share',
    totalTripValue: 'Total Trip Value',
    amountReceived: 'Amount Received',
    remainingDept: 'Remaining (Transport Dept.)',
    pendingCollection: 'Pending collection from department',
    mokhalphaFines: 'Mokhalpha Fines',
    loggedViolations: 'Logged traffic & route violations',
    searchPlaceholder: 'Search delivery no., route city, or mokhalpha...',
    filterAll: 'All',
    filterPaid: 'Paid',
    filterUnpaid: 'Unpaid',
    scopeAll: 'All Routes',
    scopeLocal: 'Local (KSA)',
    scopeInternational: 'International',
    noTripsYet: 'No trips logged yet',
    noMatchingRecords: 'No records match your current filter',
    emptyTripsHint:
      'Use "Scan & Log Trip" in the top navigation bar to scan your first delivery note or mokhalpha slip.',
    emptyFilterHint: 'Try clearing the search query or switching between Paid and Unpaid filters.',
    colDate: 'Date of Loading',
    colOffLoadingDate: 'Date of Unloading',
    colHandover: 'DN Handover',
    colDeliveryNo: 'Delivery No.',
    colRoute: 'Route',
    colScope: 'Trip Type',
    colTripAmt: 'Trip Amt',
    colReceived: 'Received',
    colRemaining: 'Remaining',
    colMokhalpha: 'Mokhalpha',
    colStatus: 'Status',
    colAttachment: 'Attachment',
    colActions: 'Actions',
    statusPaid: 'Paid',
    statusUnpaid: 'Unpaid',
    btnScan: 'View',
    btnMarkPaid: 'Mark Paid',
    attachmentPdf: 'PDF File',
    attachmentScan: 'A4 Scan',
    attachmentLoading: 'Attachment',
    tapToViewAttachment: 'Tap to view attachment',
    tripCountWord: 'trip(s)',
    paidTotalWord: 'Paid total',
    tripAmtShort: 'Trip Amt',
    receivedShort: 'Received',
    remainingShort: 'Remaining',

    modalNewTitle: 'Scan Document & Log Trip',
    modalEditTitle: 'Edit Trip',
    modalSubtitle:
      'Scan or upload photo/PDF delivery note or mokhalpha slip, verify route & balances, and save to cloud backup.',
    camScannerHeading: 'CamScanner · A4 Portrait',
    btnCleanHd: 'Clean HD',
    btnCrop: 'Crop',
    btnSecondPage: '+ 2nd Page',
    camHdTitle: 'CamScanner HD & PDF Upload',
    camHdDesc:
      'Capture with camera or upload a photo/PDF delivery note to auto-crop, sharpen text, extract fields with AI, and save.',
    openCamera: 'Open Camera',
    rescanCamera: 'Rescan Camera',
    uploadPhoto: 'Upload Photo / PDF',
    cancelCamera: 'Cancel Camera',
    captureDocument: 'Capture Document',
    captureSecondPage: 'Capture 2nd Page',
    autoFillBtn: 'Auto-Fill & Categorize Scan',
    autoCategorizingBtn: 'Auto-Categorizing & Filling...',
    aiAnalyzingBanner:
      'Analyzing delivery note with Gemini AI to populate Trip From, Trip To, and Trip Amount...',
    aiFilledTag: 'AI filled',
    lockedPaidBanner:
      'This trip is marked Paid. Unlock it to edit route, amounts, or mokhalpha details.',
    unlockTripBtn: 'Unlock Trip',
    unlockingBtn: 'Unlocking...',
    fieldDate: 'Date of Loading',
    fieldOffLoadingDate: 'Date of Unloading',
    fieldDeliveryNo: 'Delivery No. / Waybill',
    fieldTripFrom: 'Trip From (Origin)',
    fieldTripTo: 'Trip To (Destination)',
    fieldTripScope: 'Trip Route Type',
    tripScopeLocalHint: 'Domestic Saudi Arabia route (Riyadh, Jeddah, Dammam, etc.)',
    tripScopeInternationalHint: 'Cross-border GCC / International route (UAE, Bahrain, Qatar, Oman, Jordan, etc.)',
    fieldTripAmount: 'Total Trip Amount (SAR)',
    fieldAmountReceived: 'Amount Received (SAR)',
    fieldRemainingDept: 'Remaining (Transport Dept.)',
    paymentStatusLabel: 'Payment Status',
    paymentStatusHint: 'Mark Paid when full trip amount is settled.',
    fieldMokhalphaDetails: 'Mokhalpha Details (Traffic / Transport Violation)',
    fieldMokhalphaAmount: 'Mokhalpha Fine (SAR)',
    fieldNotes: 'Notes (Optional)',
    remainingToCollect: 'Remaining to collect:',
    btnCancel: 'Cancel',
    btnSaveChanges: 'Save Changes',
    btnSaveTripScan: 'Save Trip & Scan',
    btnSaving: 'Saving...',

    stepCropTitle: 'Step 1 · Smart Crop & Straighten',
    stepEnhanceTitle: 'Step 2 · CamScanner Clean HD',
    btnAuto: 'Auto',
    btnAll: 'All',
    btnCompare: 'Compare',
    btnCleanShadows: 'Clean Shadows',
    btnTune: 'Tune',
    btnErase: 'Erase',
    btnMark: 'Mark',
    btnNextEnhance: 'Next · Clean HD A4',
    btnSaveA4Scan: 'Save A4 Scan',
    cleaningWait: 'Cleaning & Sharpening A4...',
    resetDefaults: 'Reset Defaults',
    sharpnessLabel: 'Sharpness',
    brightnessLabel: 'Brightness',
    contrastLabel: 'Contrast',
    denoiseLabel: 'Smooth paper background (Denoise)',

    tripAmountLabel: 'Trip Amount',
    settlementStatusLabel: 'Settlement Status',
    paidSettled: 'Paid · Settled',
    unpaidDue: 'Unpaid · Balance Due',
    paymentCollectionHeading: 'Transport Dept. Payment Collection',
    reopenUnpaid: 'Reopen as Unpaid',
    updateReceivedBtn: 'Update Received',
    markFullPaidBtn: 'Mark Full Paid',
    paidLockNote:
      'This delivery is marked Paid. Reopen as Unpaid if you need to adjust amounts or edit trip details.',
    mokhalphaDetailsHeading: 'Mokhalpha / Violation Details',
    dispatchNotesHeading: 'Dispatch Notes',
    scannedDocHeading: 'Attached Document · A4 (210 × 297 mm)',
    downloadA4Jpeg: 'Download A4 JPEG',
    downloadPdfDoc: 'Download PDF',
    convertToHdScan: 'Convert to HD Scan',
    loadingScanText: 'Loading scanned document...',
    noScanAttached: 'No document scan attached to this trip.',
    confirmDeleteQuestion: 'Delete permanently?',
    confirmDeleteBtn: 'Confirm Delete',
    deletingBtn: 'Deleting...',
    deleteBtn: 'Delete',
    editTripBtn: 'Edit Trip',

    reportsHeading: 'Transport Payment & Mokhalpha Reports',
    reportsSubheading:
      'Filter Paid, Unpaid, or all trips and export ready-to-send JPEG, PDF, or WhatsApp statements.',
    allTripsTab: 'All Trips',
    paidOnlyTab: 'Paid Only',
    unpaidOnlyTab: 'Unpaid Only',
    fromDate: 'From Date',
    toDate: 'To Date',
    includeScansPdf: 'Include scanned documents in PDF',
    downloadJpegReport: 'Download JPEG Report',
    downloadPdfReport: 'Download PDF Report',
    shareReport: 'Share Report',
    sendWhatsApp: 'Send via WhatsApp',
    copyText: 'Copy Text',
    copiedText: 'Copied',
    statementPreview: 'Statement Preview',
    noMatchingReports: 'No trips match the selected status and date range.',
    settledTripsCount: 'settled trip(s)',
    unpaidTripsCount: 'unpaid trip(s)',
    includedBreakdown: 'Included in statement breakdown',

    settingsHeading: 'Settings & Profile',
    settingsSubheading:
      'Choose language, upload your truck or driver photos, edit banner names, and manage cloud backup.',
    sectionBannerTitle: 'Fleet Banner Image & Name',
    sectionBannerDesc:
      'Upload your own truck photo or edit/delete the banner label shown on your top header card.',
    uploadOwnImage: 'Upload Own Image',
    deleteImage: 'Delete Image',
    fleetBannerNameLabel: 'Fleet / Banner Name',
    btnReset: 'Reset',
    btnDeleteName: 'Delete Name',
    sectionScrollingTruckTitle: 'Scrolling 3D Flatbed Semi-Truck (Header Road)',
    sectionScrollingTruckDesc:
      'Upload your own flatbed truck image or animated GIF to scroll left-to-right on the top header road.',
    default3dTruckActive: 'Default 3D Animated Flatbed Semi-Truck Active',
    uploadScrollingTruckBtn: 'Upload Scrolling Truck Image / GIF',
    resetDefault3dTruckBtn: 'Reset Default 3D Truck',
    sectionDriverTitle: 'Driver Photo & Truck Details',
    sectionDriverDesc: 'Customize your driver portrait and transport credentials used on reports.',
    uploadDriverPhoto: 'Upload Driver Photo',
    deletePhoto: 'Delete Photo',
    driverNameLabel: 'Driver Name',
    truckPlateLabel: 'Truck Plate Number',
    transportCompanyLabel: 'Transport Department / Company',
    mobileNumberLabel: 'Mobile Number',
    saveSettingsBtn: 'Save Settings',
    sectionCloudTitle: 'Cloud Backup & Account',
    sectionCloudDesc: 'Manage Google Drive/Firestore cloud sync, switch accounts, or sign out.',
    switchGoogleAccountBtn: 'Switch Google Account',
    exitLocalSessionBtn: 'Exit Local Session',
    uploadingText: 'Uploading...',
    settingsLockedTitle: 'Settings Saved & Locked',
    settingsLockedDesc:
      'Editing is disabled after saving so nothing changes accidentally. Tap Edit to modify or Delete to reset.',
    settingsEditingTitle: 'Edit Mode Active',
    settingsEditingDesc:
      'Update your fleet banner, scrolling truck, or driver info, then tap Save Settings to lock.',
    btnEditSettings: 'Edit',
    btnDeleteSettings: 'Delete',
    confirmDeleteSettingsQuestion: 'Delete all saved settings & photos?',
    settingsDeletedNotice: 'Saved settings deleted and reset to defaults.',
    settingsSavedLockedNotice: 'Settings saved and locked. Tap Edit anytime to make changes.',
    lockedBadge: 'Locked',
    readySaveNotice: 'Updated — tap Save Settings to save & lock.',

    profileModalTitle: 'Driver & Truck Profile',
    saveProfileBtn: 'Save Profile',

    installAppBtn: 'Install App',
    installMobileAppTitle: 'Mobile App (Android & iPhone)',
    installMobileAppDesc:
      'Install My Fleet Manager onto your phone home screen for full-screen mobile access, camera scanning, and offline support.',
    mobileAppInstalledBadge: 'Installed Mobile App Active',
    openInstallGuideBtn: 'Install Mobile App',
    offlineBannerText: 'Offline Mode — Cached data is being used.',
    tabTrips: 'Trips',
    tabFines: 'Fines',
    tabScan: 'Scan',
    tabReports: 'Reports',
    tabSettings: 'Settings',

    biometricHeading: 'Biometric Access (FaceID / Fingerprint)',
    biometricSetupDesc: 'Enroll FaceID, TouchID, or Fingerprint on this device for instant 1-tap login.',
    biometricReadyDesc: 'Verify with your device FaceID or Fingerprint to sign in securely.',
    biometricSignInBtn: 'Sign in with FaceID / Fingerprint',
    biometricUnlockBtn: 'Unlock with FaceID / Fingerprint',
    biometricSetupBtn: 'Set up FaceID / Fingerprint',
    biometricRegisteringBtn: 'Setting up biometrics...',
    biometricVerifyingBtn: 'Waiting for FaceID / Fingerprint...',
    biometricVerifiedBadge: 'Biometric Verified',
    biometricLockBtn: 'Lock App',
    biometricLockedTitle: 'App Locked with Biometrics',
    biometricLockedSubtitle: 'Verify with FaceID or Fingerprint to access your trips, scans, and ledger.',
    biometricNotSupported: 'Biometric platform authenticator is unavailable on this browser or device.',
    biometricIframeNotice: 'Embedded preview frame blocked biometric prompt. Open in a new browser tab or install the Mobile App to use FaceID / Fingerprint.',
    biometricSectionTitle: 'Biometric Security (FaceID / Fingerprint)',
    biometricSectionDesc: 'Use WebAuthn passkeys on your phone or laptop for fast, hardware-backed login and app lock.',
    biometricEnrolledLabel: 'Biometric Passkey Active',
    biometricNotEnrolledLabel: 'Not Configured on This Device',
    biometricRequireOnOpenLabel: 'Require FaceID / Fingerprint on App Launch',
    biometricRequireOnOpenDesc: 'Protect your fleet ledger with a biometric prompt whenever you open the app.',
    biometricAddPasskeyBtn: 'Register FaceID / Fingerprint',
    biometricRemovePasskeyBtn: 'Remove Passkey',
    biometricLastUsedLabel: 'Last verified',
    biometricDriverNamePlaceholder: 'Driver name for this device (optional)',
    biometricOrDivider: 'or continue with',
    biometricCloudReconnectBtn: 'Sync Google Cloud',

    handoverDone: 'Handed Over',
    handoverPending: 'Pending DN',
    markHandoverLabel: 'Delivery Note Handed Over to Transport Dept',
    markHandoverHint: 'Mark checked once the physical delivery note is submitted to Transport Dept for payment receiving.',
    handoverDateLabel: 'Handover Date',
    bulkHandoverBtn: 'Handover to Transport Dept',
    bulkClearHandoverBtn: 'Clear Handover',
    bulkSelectAll: 'Select All',
    bulkSelectPending: 'Select Pending DN',
    bulkClearSelection: 'Clear',
    selectedCountWord: 'selected',
    handoverSavedNotice: 'Delivery note handover status updated for Transport Dept payment receiving.',
    statementHandoverHint: 'Tap ✓ on any row in the Statement list to mark the delivery note handed over to Transport Dept.',
    handedCountLabel: 'DN handed over',
    dnHandoverShort: 'DN Handed',

    tabDiesel: 'Diesel',
    dieselHeading: 'Diesel Account & Fuel Balance',
    dieselSubheading: 'Track how much diesel you received and how much balance is pending to collect.',
    addDieselBtn: 'Add Diesel Entry',
    editDieselTitle: 'Edit Diesel Entry',
    newDieselTitle: 'New Diesel Entry',
    dieselModalSubtitle: 'Log diesel allowance or pump bill, how much diesel you received, and track remaining balance to collect.',
    dieselTotalCardLabel: 'Total Diesel Account',
    dieselReceivedCardLabel: 'Diesel Received',
    dieselRemainingCardLabel: 'Remaining Balance Due',
    dieselLitersCardLabel: 'Diesel Quantity (Liters)',
    dieselTotalSub: 'Approved / total fuel value',
    dieselReceivedSub: 'Settled & received so far',
    dieselRemainingSub: 'Pending to collect from dept.',
    dieselLitersSub: 'Received vs remaining liters',
    dieselSearchPlaceholder: 'Search station, pump, delivery no., or notes...',
    dieselFilterAll: 'All',
    dieselFilterPending: 'Pending',
    dieselFilterSettled: 'Settled',
    dieselEmptyTitle: 'No diesel entries logged yet',
    dieselEmptyHint: 'Tap "Add Diesel Entry" to record diesel received and track any remaining diesel balance due to you.',
    dieselColDate: 'Date',
    dieselColStation: 'Pump / Route',
    dieselColTripRef: 'Trip Ref',
    dieselColMethod: 'Mode',
    dieselColTotal: 'Total (SAR)',
    dieselColReceived: 'Received',
    dieselColRemaining: 'Remaining',
    dieselColLiters: 'Liters',
    dieselColStatus: 'Status',
    dieselColActions: 'Actions',
    dieselStatusPending: 'Pending',
    dieselStatusSettled: 'Settled',
    dieselMethodCompanyPump: 'Company Pump',
    dieselMethodCash: 'Cash',
    dieselMethodCard: 'Fuel Card',
    dieselMethodPocket: 'Driver Pocket',
    dieselFieldDate: 'Entry Date',
    dieselFieldStation: 'Fuel Station / Pump / Route',
    dieselFieldStationPlaceholder: 'e.g. Aldrees Riyadh, SASCO Dammam...',
    dieselFieldDeliveryNo: 'Linked Delivery No. (Optional)',
    dieselFieldDeliveryPlaceholder: 'Select or enter Delivery No.',
    dieselFieldMethod: 'Payment / Issue Mode',
    dieselFieldTotalAmount: 'Total Diesel Payable (SAR)',
    dieselFieldReceivedAmount: 'Diesel Received (SAR)',
    dieselFieldRemainingAmount: 'Remaining Balance Due (SAR)',
    dieselFieldTotalLiters: 'Total Liters (Optional)',
    dieselFieldReceivedLiters: 'Liters Received (Optional)',
    dieselFieldOdometer: 'Odometer Km (Optional)',
    dieselFieldStatus: 'Account Status',
    dieselFieldNotes: 'Notes / Slip No. (Optional)',
    dieselFieldNotesPlaceholder: 'Pump receipt number or supervisor remarks...',
    dieselSaveBtn: 'Save Diesel Entry',
    dieselUpdateBtn: 'Update Diesel Entry',
    dieselMarkFullBtn: 'Mark Settled',
    dieselReceiveMoreBtn: 'Receive / Adjust',
    dieselReopenBtn: 'Reopen as Pending',
    dieselLockedNotice: 'This diesel entry is marked Settled. Reopen it to adjust total amounts or details.',
    dieselAddPartialLabel: 'Record Received Diesel / Balance Payment',
    dieselQuickAddAmount: 'Amount Received Now (SAR)',
    dieselQuickAddLiters: 'Liters Received Now (L)',
    dieselApplyReceiveBtn: 'Add to Received',
    dieselExportJpeg: 'Diesel JPEG',
    dieselExportPdf: 'Diesel PDF',
    dieselShareBtn: 'Share Diesel Ledger',
    dieselWhatsAppBtn: 'WhatsApp',
    dieselSavedNotice: 'Diesel entry saved.',
    dieselDeletedNotice: 'Diesel entry deleted.',
    dieselNoMatchHint: 'Try clearing search or changing the Pending / Settled filter.',
    dieselLitersShort: 'L',
    addManualDieselBtn: 'Add Manual Diesel',
    dieselAutoUpdateTitle: 'Auto-Update Diesel Ledger',
    dieselAutoUpdateDesc: 'Automatically creates or updates a diesel entry whenever a trip is logged or edited. Manual entries work alongside anytime.',
    dieselAutoEnabledLabel: 'Auto-Update on Trip Save',
    dieselAutoLocalSar: 'Local Default (SAR)',
    dieselAutoLocalLiters: 'Local Default (L)',
    dieselAutoIntlSar: 'Intl Default (SAR)',
    dieselAutoIntlLiters: 'Intl Default (L)',
    dieselAutoDefaultMode: 'Default Issue Mode',
    dieselSyncTripsBtn: 'Sync Trips to Diesel',
    dieselSyncingBtn: 'Syncing...',
    dieselSourceAll: 'All Entries',
    dieselSourceAuto: 'Auto (Trip)',
    dieselSourceManual: 'Manual',
    dieselSourceAutoTag: 'Auto',
    dieselSourceManualTag: 'Manual',
    dieselQuickReceiveBtn: '+ Receive',
    dieselScanReceiptBtn: 'Scan Fuel Receipt (AI Auto-Fill)',
    dieselScanningReceiptBtn: 'Reading Fuel Receipt...',
    dieselReceiptFilledNotice: 'Fuel receipt details auto-filled. Verify SAR and liters before saving.',
    tripDieselSectionTitle: 'Auto-Update Diesel Allowance',
    tripDieselAutoHint: 'Automatically adds or updates a linked entry in the Diesel Ledger when this trip is saved.',
    tripDieselAmountLabel: 'Diesel Amount (SAR)',
    tripDieselLitersLabel: 'Diesel Liters (L)',
    dieselQuickCardTitle: 'Diesel Ledger Balance',
    dieselOpenSectionBtn: 'Open Diesel Section',

    colDieselHisab: 'Diesel Hisab',
    colCombinedStatus: 'Trip & Diesel Status',
    filterDieselPending: 'Diesel Pending',
    filterDieselSettled: 'Diesel Settled',
    dieselNotAdded: 'Not Added',
    addDieselForTripBtn: '+ Add Diesel',
    settleDieselQuickBtn: 'Settle Diesel',
    tripLabelShort: 'Trip',
    dieselLabelShort: 'Diesel',
    tripDieselStationLabel: 'Fuel Pump / Route',
    tripDieselReceivedLabel: 'Diesel Received (SAR)',
    tripDieselReceivedLitersLabel: 'Received Liters (L)',
    tripDieselRemainingLabel: 'Diesel Balance',
    drawerDieselHeading: 'Diesel Account & Status',
    drawerNoDieselDesc: 'No diesel allowance logged for this trip yet.',
  },

  ar: {
    appBrand: 'My Fleet Manager',
    appSubtitle: 'ماسح مستندات الشحن السعودي وسجل المدفوعات',
    loadingWorkspace: 'جاري تحميل مساحة العمل...',
    signInWithGoogle: 'تسجيل الدخول عبر Google',
    connecting: 'جاري الاتصال...',
    signInHeading: 'سجّل الدخول إلى حساب السائق',
    signInDesc:
      'يفتح كل حساب Google سجل نقل خاصاً ومستقلاً مع مسح مستندات A4 وأرصدة الرحلات والمخالفات والنسخ الاحتياطي السحابي.',
    continueGoogle: 'المتابعة باستخدام حساب Google',
    openingGoogle: 'جاري فتح تسجيل دخول Google...',
    startGuest: 'بدء جلسة محلية جديدة (بدون نسخ احتياطي سحابي)',
    ksaTransportTag: 'لوجستيات النقل السعودي',
    privateCloudDesc: 'حساب سحابي خاص لكل سائق',
    languageLabel: 'لغة التطبيق',
    languageDesc: 'اختر لغتك المفضلة (الإنجليزية، العربية، الأردية، أو الهندية).',

    navTripsLedger: 'سجل الرحلات',
    navDieselHisab: 'حساب الديزل',
    navMokhalphaLog: 'سجل المخالفات',
    navReportsExport: 'التقارير والتصدير',
    navSettings: 'الإعدادات',
    navSettingsProfile: 'الإعدادات والملف الشخصي',
    navAboutUs: 'من نحن',
    navContactUs: 'اتصل بنا',
    navPrivacyPolicy: 'سياسة الخصوصية',
    navDisclaimer: 'إخلاء المسؤولية',
    navTerms: 'الشروط والأحكام',
    navSitemap: 'خريطة الموقع',
    backToHomeBtn: 'رجوع',
    allPages: 'جميع الصفحات',
    scanAndLogTrip: 'مسح وتسجيل رحلة',

    transportDeptNotSet: 'قسم النقل غير محدد',
    noPlate: 'بدون لوحة',
    cloudSynced: 'السحابة · متزامن',
    cloudLocal: 'السحابة · محلي',
    signInForCloud: 'سجّل الدخول للنسخ الاحتياطي السحابي',
    switchBtn: 'تبديل',
    signOutBtn: 'خروج',
    signInBtn: 'دخول',
    exitBtn: 'إنهاء',

    tripsHeading: 'سجل رحلات النقل والمدفوعات',
    tripsSubheading:
      'تتبّع أرقام التسليم، المسارات السعودية، المبالغ المستلمة، ومتبقي حساب قسم النقل.',
    mokhalphaHeading: 'سجل المخالفات المرورية',
    mokhalphaSubheading: 'تتبّع مخالفات المرور والنقل مع تسويات الرحلات.',
    exportJpeg: 'تصدير JPEG',
    exportPdf: 'تصدير PDF',
    share: 'مشاركة',
    totalTripValue: 'إجمالي قيمة الرحلات',
    amountReceived: 'المبلغ المستلم',
    remainingDept: 'المتبقي (قسم النقل)',
    pendingCollection: 'بانتظار التحصيل من القسم',
    mokhalphaFines: 'غرامات المخالفات',
    loggedViolations: 'المخالفات المرورية المسجلة',
    searchPlaceholder: 'ابحث برقم التسليم أو المدينة أو المخالفة...',
    filterAll: 'الكل',
    filterPaid: 'مدفوع',
    filterUnpaid: 'غير مدفوع',
    scopeAll: 'كل المسارات',
    scopeLocal: 'محلي (السعودية)',
    scopeInternational: 'دولي',
    noTripsYet: 'لا توجد رحلات مسجلة بعد',
    noMatchingRecords: 'لا توجد سجلات مطابقة للبحث الحالي',
    emptyTripsHint:
      'استخدم زر "مسح وتسجيل رحلة" في الأعلى لمسح أول بوليصة شحن أو مخالفة.',
    emptyFilterHint: 'جرّب مسح نص البحث أو التبديل بين المدفوع وغير المدفوع.',
    colDate: 'تاريخ التحميل',
    colOffLoadingDate: 'تاريخ التفريغ',
    colHandover: 'تسليم البوليصة',
    colDeliveryNo: 'رقم التسليم',
    colRoute: 'المسار',
    colScope: 'نوع الرحلة',
    colTripAmt: 'مبلغ الرحلة',
    colReceived: 'المستلم',
    colRemaining: 'المتبقي',
    colMokhalpha: 'المخالفة',
    colStatus: 'الحالة',
    colAttachment: 'المرفق',
    colActions: 'إجراءات',
    statusPaid: 'مدفوع',
    statusUnpaid: 'غير مدفوع',
    btnScan: 'عرض',
    btnMarkPaid: 'تحديد كمدفوع',
    attachmentPdf: 'ملف PDF',
    attachmentScan: 'مسح A4',
    attachmentLoading: 'مرفق',
    tapToViewAttachment: 'اضغط لعرض المرفق',
    tripCountWord: 'رحلة',
    paidTotalWord: 'إجمالي المدفوع',
    tripAmtShort: 'المبلغ',
    receivedShort: 'المستلم',
    remainingShort: 'المتبقي',

    modalNewTitle: 'مسح مستند وتسجيل رحلة',
    modalEditTitle: 'تعديل الرحلة',
    modalSubtitle:
      'امسح أو ارفع صورة / PDF لبوليصة الشحن أو المخالفة وتحقق من المسار والمبالغ ثم احفظ في السحابة.',
    camScannerHeading: 'CamScanner · صفحة A4 عمودية',
    btnCleanHd: 'تنظيف HD',
    btnCrop: 'قص',
    btnSecondPage: '+ صفحة ثانية',
    camHdTitle: 'التقاط مستند HD ورفع PDF',
    camHdDesc:
      'التقط بالكاميرا أو ارفع صورة أو ملف PDF لبوليصة الشحن للقص وتوضيح النص واستخراج البيانات بالذكاء الاصطناعي.',
    openCamera: 'فتح الكاميرا',
    rescanCamera: 'إعادة التصوير',
    uploadPhoto: 'رفع صورة / PDF',
    cancelCamera: 'إلغاء الكاميرا',
    captureDocument: 'التقاط المستند',
    captureSecondPage: 'التقاط الصفحة الثانية',
    autoFillBtn: 'تعبئة وتصنيف تلقائي بالذكاء الاصطناعي',
    autoCategorizingBtn: 'جاري التحليل والتعبئة...',
    aiAnalyzingBanner:
      'جاري تحليل بوليصة الشحن بذكاء Gemini لتعبئة من / إلى / مبلغ الرحلة...',
    aiFilledTag: 'تعبئة ذكية',
    lockedPaidBanner:
      'هذه الرحلة محددة كمدفوعة. قم بإلغاء القفل لتعديل المسار أو المبالغ أو المخالفة.',
    unlockTripBtn: 'فتح القفل',
    unlockingBtn: 'جاري الفتح...',
    fieldDate: 'تاريخ التحميل',
    fieldOffLoadingDate: 'تاريخ التفريغ',
    fieldDeliveryNo: 'رقم التسليم / البوليصة',
    fieldTripFrom: 'الرحلة من (المصدر)',
    fieldTripTo: 'الرحلة إلى (الوجهة)',
    fieldTripScope: 'نوع مسار الرحلة',
    tripScopeLocalHint: 'مسار داخلي داخل المملكة (الرياض، جدة، الدمام، إلخ)',
    tripScopeInternationalHint: 'مسار دولي / خارج المملكة (الإمارات، البحرين، قطر، عُمان، الأردن، إلخ)',
    fieldTripAmount: 'إجمالي مبلغ الرحلة (ريال)',
    fieldAmountReceived: 'المبلغ المستلم (ريال)',
    fieldRemainingDept: 'المتبقي (قسم النقل)',
    paymentStatusLabel: 'حالة الدفع',
    paymentStatusHint: 'حدد مدفوع عند استلام كامل مبلغ الرحلة.',
    fieldMokhalphaDetails: 'تفاصيل المخالفة (مرور / نقل)',
    fieldMokhalphaAmount: 'قيمة المخالفة (ريال)',
    fieldNotes: 'ملاحظات (اختياري)',
    remainingToCollect: 'المتبقي للتحصيل:',
    btnCancel: 'إلغاء',
    btnSaveChanges: 'حفظ التغييرات',
    btnSaveTripScan: 'حفظ الرحلة والمستند',
    btnSaving: 'جاري الحفظ...',

    stepCropTitle: 'الخطوة ١ · القص الذكي وضبط الزوايا',
    stepEnhanceTitle: 'الخطوة ٢ · تنظيف CamScanner HD',
    btnAuto: 'تلقائي',
    btnAll: 'الكل',
    btnCompare: 'مقارنة',
    btnCleanShadows: 'إزالة الظلال',
    btnTune: 'ضبط',
    btnErase: 'مسح',
    btnMark: 'تظليل',
    btnNextEnhance: 'التالي · تنظيف A4',
    btnSaveA4Scan: 'حفظ مستند A4',
    cleaningWait: 'جاري تنظيف وتوضيح المستند...',
    resetDefaults: 'إعادة الافتراضي',
    sharpnessLabel: 'الحدة والوضوح',
    brightnessLabel: 'السطوع',
    contrastLabel: 'التباين',
    denoiseLabel: 'تنعيم خلفية الورق (إزالة التشويش)',

    tripAmountLabel: 'مبلغ الرحلة',
    settlementStatusLabel: 'حالة التسوية',
    paidSettled: 'مدفوع · مكتمل',
    unpaidDue: 'غير مدفوع · رصيد مستحق',
    paymentCollectionHeading: 'تحصيل الدفعات من قسم النقل',
    reopenUnpaid: 'إعادة الفتح كغير مدفوع',
    updateReceivedBtn: 'تحديث المستلم',
    markFullPaidBtn: 'تحديد مدفوع بالكامل',
    paidLockNote:
      'تم تحديد هذا التسليم كمدفوع. أعد فتحه كغير مدفوع لتعديل المبالغ أو التفاصيل.',
    mokhalphaDetailsHeading: 'تفاصيل المخالفة',
    dispatchNotesHeading: 'ملاحظات الإرسال',
    scannedDocHeading: 'المستند المرفق · A4 (٢١٠ × ٢٩٧ مم)',
    downloadA4Jpeg: 'تنزيل A4 JPEG',
    downloadPdfDoc: 'تنزيل PDF',
    convertToHdScan: 'تحويل لمسح HD',
    loadingScanText: 'جاري تحميل المستند الممسوح...',
    noScanAttached: 'لا يوجد مستند مرفق لهذه الرحلة.',
    confirmDeleteQuestion: 'حذف نهائي؟',
    confirmDeleteBtn: 'تأكيد الحذف',
    deletingBtn: 'جاري الحذف...',
    deleteBtn: 'حذف',
    editTripBtn: 'تعديل الرحلة',

    reportsHeading: 'تقارير مدفوعات النقل والمخالفات',
    reportsSubheading:
      'فرز الرحلات المدفوعة أو غير المدفوعة وتصدير كشوف جاهزة بصيغة JPEG أو PDF أو واتساب.',
    allTripsTab: 'جميع الرحلات',
    paidOnlyTab: 'المدفوعة فقط',
    unpaidOnlyTab: 'غير المدفوعة فقط',
    fromDate: 'من تاريخ',
    toDate: 'إلى تاريخ',
    includeScansPdf: 'تضمين صور المستندات في PDF',
    downloadJpegReport: 'تنزيل تقرير JPEG',
    downloadPdfReport: 'تنزيل تقرير PDF',
    shareReport: 'مشاركة التقرير',
    sendWhatsApp: 'إرسال عبر واتساب',
    copyText: 'نسخ النص',
    copiedText: 'تم النسخ',
    statementPreview: 'معاينة الكشف',
    noMatchingReports: 'لا توجد رحلات مطابقة للحالة أو التاريخ المحدد.',
    settledTripsCount: 'رحلة مسددة',
    unpaidTripsCount: 'رحلة غير مدفوعة',
    includedBreakdown: 'مشمولة في تفاصيل الكشف',

    settingsHeading: 'الإعدادات والملف الشخصي',
    settingsSubheading:
      'اختر اللغة، ارفع صور الشاحنة أو السائق، عدّل اسم الأسطول، وأدر النسخ الاحتياطي السحابي.',
    sectionBannerTitle: 'صورة واسم لافتة الأسطول',
    sectionBannerDesc: 'ارفع صورة شاحنتك أو عدّل اسم الأسطول الظاهر في البطاقة العلوية.',
    uploadOwnImage: 'رفع صورة خاصة',
    deleteImage: 'حذف الصورة',
    fleetBannerNameLabel: 'اسم الأسطول / اللافتة',
    btnReset: 'إعادة ضبط',
    btnDeleteName: 'حذف الاسم',
    sectionScrollingTruckTitle: 'شاحنة السطحة ثلاثية الأبعاد المتحركة (الطريق العلوي)',
    sectionScrollingTruckDesc:
      'ارفع صورة شاحنة أو GIF متحركة لتتحرك من اليسار إلى اليمين على طريق الرأس.',
    default3dTruckActive: 'الشاحنة ثلاثية الأبعاد الافتراضية مفعّلة',
    uploadScrollingTruckBtn: 'رفع صورة / GIF للشاحنة المتحركة',
    resetDefault3dTruckBtn: 'استعادة الشاحنة الافتراضية',
    sectionDriverTitle: 'صورة السائق وبيانات الشاحنة',
    sectionDriverDesc: 'تخصيص صورة السائق وبيانات النقل المستخدمة في التقارير.',
    uploadDriverPhoto: 'رفع صورة السائق',
    deletePhoto: 'حذف الصورة',
    driverNameLabel: 'اسم السائق',
    truckPlateLabel: 'رقم لوحة الشاحنة',
    transportCompanyLabel: 'قسم النقل / الشركة',
    mobileNumberLabel: 'رقم الجوال',
    saveSettingsBtn: 'حفظ الإعدادات',
    sectionCloudTitle: 'النسخ الاحتياطي السحابي والحساب',
    sectionCloudDesc: 'إدارة المزامنة السحابية عبر Google وتبديل الحساب أو تسجيل الخروج.',
    switchGoogleAccountBtn: 'تبديل حساب Google',
    exitLocalSessionBtn: 'إنهاء الجلسة المحلية',
    uploadingText: 'جاري الرفع...',
    settingsLockedTitle: 'الإعدادات محفوظة ومقفلة',
    settingsLockedDesc:
      'تم قفل التعديل بعد الحفظ لمنع أي تغيير بالخطأ. اضغط تعديل للتغيير أو حذف لإعادة الضبط.',
    settingsEditingTitle: 'وضع التعديل مفعّل',
    settingsEditingDesc:
      'حدّث صورة الأسطول أو الشاحنة المتحركة أو بيانات السائق ثم اضغط حفظ الإعدادات للقفل.',
    btnEditSettings: 'تعديل',
    btnDeleteSettings: 'حذف',
    confirmDeleteSettingsQuestion: 'حذف جميع الإعدادات والصور المحفوظة؟',
    settingsDeletedNotice: 'تم حذف الإعدادات المحفوظة وإعادتها للوضع الافتراضي.',
    settingsSavedLockedNotice: 'تم حفظ الإعدادات وقفلها. اضغط تعديل في أي وقت لإجراء تغييرات.',
    lockedBadge: 'مقفل',
    readySaveNotice: 'تم التحديث — اضغط حفظ الإعدادات للحفظ والقفل.',

    profileModalTitle: 'ملف السائق والشاحنة',
    saveProfileBtn: 'حفظ الملف',

    installAppBtn: 'تثبيت التطبيق',
    installMobileAppTitle: 'تطبيق الجوال (أندرويد وآيفون)',
    installMobileAppDesc:
      'ثبّت تطبيق My Fleet Manager على شاشة هاتفك الرئيسية للوصول بملء الشاشة ومسح المستندات والعمل دون إنترنت.',
    mobileAppInstalledBadge: 'تطبيق الجوال مثبت ويعمل',
    openInstallGuideBtn: 'تثبيت تطبيق الجوال',
    offlineBannerText: 'وضع عدم الاتصال — يتم استخدام البيانات المخزنة.',
    tabTrips: 'الرحلات',
    tabFines: 'المخالفات',
    tabScan: 'مسح',
    tabReports: 'التقارير',
    tabSettings: 'الإعدادات',

    biometricHeading: 'الدخول بالبصمة أو الوجه (FaceID / بصمة الإصبع)',
    biometricSetupDesc: 'سجّل بصمة الوجه أو الإصبع على هذا الجهاز لتسجيل دخول فوري بنقرة واحدة.',
    biometricReadyDesc: 'تحقق ببصمة الوجه أو الإصبع للدخول بشكل آمن.',
    biometricSignInBtn: 'تسجيل الدخول بالوجه أو البصمة',
    biometricUnlockBtn: 'فتح القفل بالوجه أو البصمة',
    biometricSetupBtn: 'إعداد بصمة الوجه / الإصبع',
    biometricRegisteringBtn: 'جاري إعداد التحقق الحيوي...',
    biometricVerifyingBtn: 'بانتظار بصمة الوجه أو الإصبع...',
    biometricVerifiedBadge: 'موثّق حيويًا',
    biometricLockBtn: 'قفل التطبيق',
    biometricLockedTitle: 'التطبيق مقفل بالتحقق الحيوي',
    biometricLockedSubtitle: 'تحقق عبر FaceID أو بصمة الإصبع للوصول إلى الرحلات والمستندات.',
    biometricNotSupported: 'التحقق الحيوي غير متاح في هذا المتصفح أو الجهاز.',
    biometricIframeNotice: 'نافذة المعاينة تمنع نافذة البصمة. افتح التطبيق في تبويب جديد أو ثبّت تطبيق الجوال لاستخدام بصمة الوجه أو الإصبع.',
    biometricSectionTitle: 'الأمان الحيوي (FaceID / البصمة)',
    biometricSectionDesc: 'استخدم مفاتيح مرور WebAuthn على هاتفك لتسجيل دخول سريع وقفل التطبيق.',
    biometricEnrolledLabel: 'مفتاح المرور الحيوي نشط',
    biometricNotEnrolledLabel: 'غير مُعدّ على هذا الجهاز',
    biometricRequireOnOpenLabel: 'طلب بصمة الوجه / الإصبع عند فتح التطبيق',
    biometricRequireOnOpenDesc: 'احمِ سجل الأسطول بالتحقق الحيوي عند كل فتح للتطبيق.',
    biometricAddPasskeyBtn: 'تسجيل بصمة الوجه / الإصبع',
    biometricRemovePasskeyBtn: 'إزالة مفتاح المرور',
    biometricLastUsedLabel: 'آخر تحقق',
    biometricDriverNamePlaceholder: 'اسم السائق لهذا الجهاز (اختياري)',
    biometricOrDivider: 'أو المتابعة عبر',
    biometricCloudReconnectBtn: 'مزامنة سحابة Google',

    handoverDone: 'تم التسليم',
    handoverPending: 'بانتظار التسليم',
    markHandoverLabel: 'تم تسليم بوليصة الشحن لقسم النقل',
    markHandoverHint: 'فعّل هذا الخيار عند تسليم أصل البوليصة لقسم النقل لاستلام الدفعة.',
    handoverDateLabel: 'تاريخ التسليم للقسم',
    bulkHandoverBtn: 'تسليم المحدد لقسم النقل',
    bulkClearHandoverBtn: 'إلغاء التسليم',
    bulkSelectAll: 'تحديد الكل',
    bulkSelectPending: 'تحديد بانتظار التسليم',
    bulkClearSelection: 'مسح التحديد',
    selectedCountWord: 'محدد',
    handoverSavedNotice: 'تم تحديث حالة تسليم بوليصة الشحن لقسم النقل.',
    statementHandoverHint: 'اضغط ✓ على أي صف في كشف الحساب لتحديد تسليم البوليصة لقسم النقل.',
    handedCountLabel: 'بوليصة مسلّمة',
    dnHandoverShort: 'تسليم البوليصة',

    tabDiesel: 'الديزل',
    dieselHeading: 'حساب الديزل والرصيد المتبقي',
    dieselSubheading: 'تتبّع كمية الديزل المستلمة والمتبقي للاستلام من قسم النقل أو المحطة.',
    addDieselBtn: 'إضافة سجل ديزل',
    editDieselTitle: 'تعديل سجل الديزل',
    newDieselTitle: 'تسجيل حساب ديزل جديد',
    dieselModalSubtitle: 'سجّل إجمالي الديزل المعتمد والمستلم لمعرفة المتبقي للاستلام بدقة.',
    dieselTotalCardLabel: 'إجمالي حساب الديزل',
    dieselReceivedCardLabel: 'الديزل المستلم',
    dieselRemainingCardLabel: 'المتبقي للاستلام',
    dieselLitersCardLabel: 'كمية الديزل (لتر)',
    dieselTotalSub: 'إجمالي قيمة الديزل المعتمدة',
    dieselReceivedSub: 'المستلم حتى الآن',
    dieselRemainingSub: 'بانتظار الاستلام',
    dieselLitersSub: 'اللتر المستلم مقابل المتبقي',
    dieselSearchPlaceholder: 'ابحث باسم المحطة أو رقم التسليم أو الملاحظات...',
    dieselFilterAll: 'الكل',
    dieselFilterPending: 'متبقي',
    dieselFilterSettled: 'مكتمل',
    dieselEmptyTitle: 'لا توجد سجلات ديزل بعد',
    dieselEmptyHint: 'اضغط "إضافة سجل ديزل" لتسجيل الديزل المستلم والمتبقي.',
    dieselColDate: 'التاريخ',
    dieselColStation: 'المحطة / المسار',
    dieselColTripRef: 'مرجع الرحلة',
    dieselColMethod: 'الطريقة',
    dieselColTotal: 'الإجمالي (ريال)',
    dieselColReceived: 'المستلم',
    dieselColRemaining: 'المتبقي',
    dieselColLiters: 'اللتر',
    dieselColStatus: 'الحالة',
    dieselColActions: 'إجراءات',
    dieselStatusPending: 'متبقي',
    dieselStatusSettled: 'مكتمل',
    dieselMethodCompanyPump: 'محطة الشركة',
    dieselMethodCash: 'نقداً',
    dieselMethodCard: 'بطاقة وقود',
    dieselMethodPocket: 'على حساب السائق',
    dieselFieldDate: 'تاريخ السجل',
    dieselFieldStation: 'اسم المحطة / المسار',
    dieselFieldStationPlaceholder: 'مثال: الدريس الرياض، ساسكو الدمام...',
    dieselFieldDeliveryNo: 'رقم التسليم المرتبط (اختياري)',
    dieselFieldDeliveryPlaceholder: 'اختر أو اكتب رقم التسليم',
    dieselFieldMethod: 'طريقة الصرف / الدفع',
    dieselFieldTotalAmount: 'إجمالي الديزل المستحق (ريال)',
    dieselFieldReceivedAmount: 'الديزل المستلم (ريال)',
    dieselFieldRemainingAmount: 'المتبقي للاستلام (ريال)',
    dieselFieldTotalLiters: 'إجمالي اللترات (اختياري)',
    dieselFieldReceivedLiters: 'اللترات المستلمة (اختياري)',
    dieselFieldOdometer: 'قراءة العداد كم (اختياري)',
    dieselFieldStatus: 'حالة الحساب',
    dieselFieldNotes: 'ملاحظات / رقم الإيصال (اختياري)',
    dieselFieldNotesPlaceholder: 'رقم فاتورة المحطة أو ملاحظات...',
    dieselSaveBtn: 'حفظ سجل الديزل',
    dieselUpdateBtn: 'تحديث سجل الديزل',
    dieselMarkFullBtn: 'تحديد مكتمل',
    dieselReceiveMoreBtn: 'استلام / تعديل',
    dieselReopenBtn: 'إعادة الفتح كمتبقي',
    dieselLockedNotice: 'تم إقفال هذا السجل كمكتمل. أعد فتحه لتعديل المبالغ.',
    dieselAddPartialLabel: 'تسجيل دفعة ديزل مستلمة',
    dieselQuickAddAmount: 'المبلغ المستلم الآن (ريال)',
    dieselQuickAddLiters: 'اللترات المستلمة الآن',
    dieselApplyReceiveBtn: 'إضافة للمستلم',
    dieselExportJpeg: 'تصدير JPEG',
    dieselExportPdf: 'تصدير PDF',
    dieselShareBtn: 'مشاركة الحساب',
    dieselWhatsAppBtn: 'إرسال واتساب',
    dieselSavedNotice: 'تم حفظ سجل الديزل.',
    dieselDeletedNotice: 'تم حذف سجل الديزل.',
    dieselNoMatchHint: 'جرّب مسح البحث أو تغيير فلتر الحالة.',
    dieselLitersShort: 'لتر',
    addManualDieselBtn: 'إضافة ديزل يدوي',
    dieselAutoUpdateTitle: 'التحديث التلقائي لحساب الديزل',
    dieselAutoUpdateDesc: 'ينشئ أو يحدّث سجل ديزل تلقائياً عند تسجيل أو تعديل أي رحلة، مع إمكانية الإدخال اليدوي في أي وقت.',
    dieselAutoEnabledLabel: 'تحديث تلقائي مع الرحلات',
    dieselAutoLocalSar: 'افتراضي محلي (ريال)',
    dieselAutoLocalLiters: 'افتراضي محلي (لتر)',
    dieselAutoIntlSar: 'افتراضي دولي (ريال)',
    dieselAutoIntlLiters: 'افتراضي دولي (لتر)',
    dieselAutoDefaultMode: 'طريقة الصرف الافتراضية',
    dieselSyncTripsBtn: 'مزامنة الرحلات للديزل',
    dieselSyncingBtn: 'جاري المزامنة...',
    dieselSourceAll: 'جميع السجلات',
    dieselSourceAuto: 'تلقائي (رحلة)',
    dieselSourceManual: 'يدوي',
    dieselSourceAutoTag: 'تلقائي',
    dieselSourceManualTag: 'يدوي',
    dieselQuickReceiveBtn: '+ استلام',
    dieselScanReceiptBtn: 'مسح فاتورة الديزل (تعبئة ذكية)',
    dieselScanningReceiptBtn: 'جاري قراءة الفاتورة...',
    dieselReceiptFilledNotice: 'تمت تعبئة بيانات فاتورة الوقود تلقائياً. يرجى التحقق قبل الحفظ.',
    tripDieselSectionTitle: 'التحديث التلقائي لمخصص الديزل',
    tripDieselAutoHint: 'يضيف أو يحدّث سجل ديزل مرتبط تلقائياً عند حفظ هذه الرحلة.',
    tripDieselAmountLabel: 'مبلغ الديزل (ريال)',
    tripDieselLitersLabel: 'كمية الديزل (لتر)',
    dieselQuickCardTitle: 'رصيد حساب الديزل',
    dieselOpenSectionBtn: 'فتح قسم الديزل',

    colDieselHisab: 'حساب الديزل',
    colCombinedStatus: 'حالة الرحلة والديزل',
    filterDieselPending: 'ديزل متبقي',
    filterDieselSettled: 'ديزل خالص',
    dieselNotAdded: 'غير مضاف',
    addDieselForTripBtn: '+ إضافة ديزل',
    settleDieselQuickBtn: 'تسوية الديزل',
    tripLabelShort: 'الرحلة',
    dieselLabelShort: 'الديزل',
    tripDieselStationLabel: 'محطة الوقود / المسار',
    tripDieselReceivedLabel: 'الديزل المستلم (ر.س)',
    tripDieselReceivedLitersLabel: 'اللترات المستلمة (لتر)',
    tripDieselRemainingLabel: 'رصيد الديزل',
    drawerDieselHeading: 'حساب الديزل والحالة',
    drawerNoDieselDesc: 'لم يتم تسجيل مخصص ديزل لهذه الرحلة بعد.',
  },

  ur: {
    appBrand: 'My Fleet Manager',
    appSubtitle: 'سعودی فریٹ دستاویز اسکینر اور ادائیگی کا ریکارڈ',
    loadingWorkspace: 'اکاؤنٹ لوڈ ہو رہا ہے...',
    signInWithGoogle: 'Google سے سائن ان کریں',
    connecting: 'منسلک ہو رہا ہے...',
    signInHeading: 'اپنے ڈرائیور اکاؤنٹ میں سائن ان کریں',
    signInDesc:
      'ہر گوگل اکاؤنٹ آپ کے ٹرپ بیلنس، A4 دستاویز اسکین، مخالفة ریکارڈ اور کلاؤڈ بیک اپ کے ساتھ الگ نجی کھاتہ کھولتا ہے۔',
    continueGoogle: 'Google اکاؤنٹ کے ساتھ جاری رکھیں',
    openingGoogle: 'Google سائن ان کھل رہا ہے...',
    startGuest: 'نیا مقامی سیشن شروع کریں (بغیر کلاؤڈ بیک اپ)',
    ksaTransportTag: 'سعودی ٹرانسپورٹ لاجسٹکس',
    privateCloudDesc: 'ہر ڈرائیور کے لیے نجی کلاؤڈ اکاؤنٹ',
    languageLabel: 'ایپ کی زبان',
    languageDesc: 'اپنی پسندیدہ زبان منتخب کریں (انگریزی، عربی، اردو، یا ہندی)۔',

    navTripsLedger: 'ٹرپس لیجر',
    navDieselHisab: 'ڈیزل حساب',
    navMokhalphaLog: 'مخالفة لاگ',
    navReportsExport: 'رپورٹس اور ایکسپورٹ',
    navSettings: 'سیٹنگز',
    navSettingsProfile: 'سیٹنگز اور پروفائل',
    navAboutUs: 'ہمارے بارے میں',
    navContactUs: 'ہم سے رابطہ کریں',
    navPrivacyPolicy: 'رازداری کی پالیسی',
    navDisclaimer: 'دستبرداری',
    navTerms: 'شرائط و ضوابط',
    navSitemap: 'سائٹ میپ',
    backToHomeBtn: 'واپس',
    allPages: 'تمام صفحات',
    scanAndLogTrip: 'اسکین اور ٹرپ درج کریں',

    transportDeptNotSet: 'ٹرانسپورٹ ڈیپارٹمنٹ درج نہیں',
    noPlate: 'نمبر پلیٹ نہیں',
    cloudSynced: 'کلاؤڈ · ہم آہنگ',
    cloudLocal: 'کلاؤڈ · مقامی',
    signInForCloud: 'کلاؤڈ بیک اپ کے لیے سائن ان کریں',
    switchBtn: 'تبدیل',
    signOutBtn: 'لاگ آؤٹ',
    signInBtn: 'سائن ان',
    exitBtn: 'باہر نکلیں',

    tripsHeading: 'ٹرانسپورٹ ٹرپس اور ادائیگی لیجر',
    tripsSubheading:
      'ڈیلیوری نمبر، سعودی روٹس، وصول شدہ رقم اور ٹرانسپورٹ ڈیپارٹمنٹ کے بقایاجات کا حساب رکھیں۔',
    mokhalphaHeading: 'مخالفة خلاف ورزیوں کا ریکارڈ',
    mokhalphaSubheading: 'ٹریفک اور ٹرانسپورٹ جرمانے ٹرپ حساب کے ساتھ دیکھیں۔',
    exportJpeg: 'JPEG ڈاؤن لوڈ',
    exportPdf: 'PDF ڈاؤن لوڈ',
    share: 'شیئر کریں',
    totalTripValue: 'کل ٹرپ رقم',
    amountReceived: 'وصول شدہ رقم',
    remainingDept: 'بقایا (ٹرانسپورٹ ڈیپارٹمنٹ)',
    pendingCollection: 'ڈیپارٹمنٹ سے وصولی باقی',
    mokhalphaFines: 'مخالفة جرمانہ',
    loggedViolations: 'درج شدہ ٹریفک خلاف ورزیاں',
    searchPlaceholder: 'ڈیلیوری نمبر، شہر یا مخالفة تلاش کریں...',
    filterAll: 'سب',
    filterPaid: 'ادا شدہ',
    filterUnpaid: 'غیر ادا شدہ',
    scopeAll: 'تمام روٹس',
    scopeLocal: 'لوکل (سعودی)',
    scopeInternational: 'انٹرنیشنل',
    noTripsYet: 'ابھی کوئی ٹرپ درج نہیں ہوا',
    noMatchingRecords: 'آپ کی تلاش کے مطابق کوئی ریکارڈ نہیں ملا',
    emptyTripsHint:
      'اپنا پہلا ڈیلیوری نوٹ یا مخالفة پرچی اسکین کرنے کے لیے اوپر "اسکین اور ٹرپ درج کریں" بٹن دبائیں۔',
    emptyFilterHint: 'تلاش صاف کریں یا ادا شدہ اور غیر ادا شدہ فلٹر تبدیل کریں۔',
    colDate: 'لوڈنگ کی تاریخ',
    colOffLoadingDate: 'ان لوڈنگ کی تاریخ',
    colHandover: 'ڈیلیوری نوٹ ہینڈ اوور',
    colDeliveryNo: 'ڈیلیوری نمبر',
    colRoute: 'روٹ',
    colScope: 'ٹرپ قسم',
    colTripAmt: 'ٹرپ رقم',
    colReceived: 'وصول شدہ',
    colRemaining: 'بقایا',
    colMokhalpha: 'مخالفة',
    colStatus: 'حیثیت',
    colAttachment: 'منسلک فائل',
    colActions: 'عمل',
    statusPaid: 'ادا شدہ',
    statusUnpaid: 'بقایا',
    btnScan: 'دیکھیں',
    btnMarkPaid: 'ادا شدہ کریں',
    attachmentPdf: 'PDF فائل',
    attachmentScan: 'A4 اسکین',
    attachmentLoading: 'منسلک فائل',
    tapToViewAttachment: 'منسلک فائل دیکھنے کے لیے دبائیں',
    tripCountWord: 'ٹرپ',
    paidTotalWord: 'ادا شدہ کل',
    tripAmtShort: 'ٹرپ رقم',
    receivedShort: 'وصول',
    remainingShort: 'بقایا',

    modalNewTitle: 'دستاویز اسکین اور ٹرپ اندراج',
    modalEditTitle: 'ٹرپ ترمیم',
    modalSubtitle:
      'ڈیلیوری نوٹ یا مخالفة کی تصویر یا PDF اپ لوڈ کریں، روٹ اور رقم چیک کریں اور محفوظ کریں۔',
    camScannerHeading: 'CamScanner · A4 پورٹریٹ',
    btnCleanHd: 'کلین HD',
    btnCrop: 'کراپ',
    btnSecondPage: '+ دوسرا صفحہ',
    camHdTitle: 'CamScanner HD اور PDF اپ لوڈ',
    camHdDesc:
      'کیمرے سے تصویر کھینچیں یا تصویر / PDF اپ لوڈ کریں تاکہ صاف اسکین اور AI اندراج ہو سکے۔',
    openCamera: 'کیمرہ کھولیں',
    rescanCamera: 'دوبارہ کیمرہ',
    uploadPhoto: 'تصویر / PDF اپ لوڈ',
    cancelCamera: 'کیمرہ بند کریں',
    captureDocument: 'تصویر کھینچیں',
    captureSecondPage: 'دوسرا صفحہ کھینچیں',
    autoFillBtn: 'AI سے خودکار پر کریں',
    autoCategorizingBtn: 'AI تجزیہ اور اندراج جاری ہے...',
    aiAnalyzingBanner:
      'Gemini AI سے ڈیلیوری نوٹ پڑھ کر روٹ اور رقم خودکار بھری جا رہی ہے...',
    aiFilledTag: 'AI سے بھرا گیا',
    lockedPaidBanner:
      'یہ ٹرپ ادا شدہ ہے۔ روٹ، رقم یا مخالفة تبدیل کرنے کے لیے ان لاک کریں۔',
    unlockTripBtn: 'ان لاک کریں',
    unlockingBtn: 'ان لاک ہو رہا ہے...',
    fieldDate: 'لوڈنگ کی تاریخ',
    fieldOffLoadingDate: 'ان لوڈنگ کی تاریخ',
    fieldDeliveryNo: 'ڈیلیوری / بلٹی نمبر',
    fieldTripFrom: 'کہاں سے (Trip From)',
    fieldTripTo: 'کہاں تک (Trip To)',
    fieldTripScope: 'ٹرپ روٹ کی قسم',
    tripScopeLocalHint: 'سعودی عرب کا اندرونی روٹ (ریاض، جدہ، دمام وغیرہ)',
    tripScopeInternationalHint: 'بین الاقوامی / خلیجی روٹ (دبئی، بحرین، قطر، عمان، اردن وغیرہ)',
    fieldTripAmount: 'کل ٹرپ رقم (SAR)',
    fieldAmountReceived: 'وصول شدہ رقم (SAR)',
    fieldRemainingDept: 'بقایا (ٹرانسپورٹ ڈیپارٹمنٹ)',
    paymentStatusLabel: 'ادائیگی کی حیثیت',
    paymentStatusHint: 'پوری رقم ملنے پر ادا شدہ منتخب کریں۔',
    fieldMokhalphaDetails: 'مخالفة کی تفصیل',
    fieldMokhalphaAmount: 'مخالفة جرمانہ (SAR)',
    fieldNotes: 'نوٹس (اختیاری)',
    remainingToCollect: 'وصولی باقی:',
    btnCancel: 'منسوخ',
    btnSaveChanges: 'تبدیلیاں محفوظ کریں',
    btnSaveTripScan: 'ٹرپ اور اسکین محفوظ کریں',
    btnSaving: 'محفوظ ہو رہا ہے...',

    stepCropTitle: 'مرحلہ ١ · اسمارٹ کراپ',
    stepEnhanceTitle: 'مرحلہ ٢ · CamScanner کلین HD',
    btnAuto: 'آٹو',
    btnAll: 'مکمل',
    btnCompare: 'موازنہ',
    btnCleanShadows: 'سائے صاف کریں',
    btnTune: 'ایڈجسٹ',
    btnErase: 'صاف کریں',
    btnMark: 'ہائی لائٹ',
    btnNextEnhance: 'آگے · کلین HD A4',
    btnSaveA4Scan: 'A4 اسکین محفوظ کریں',
    cleaningWait: 'A4 صاف اور واضح ہو رہا ہے...',
    resetDefaults: 'ری سیٹ',
    sharpnessLabel: 'صفائی / تیز پن',
    brightnessLabel: 'روشنی',
    contrastLabel: 'کنٹراسٹ',
    denoiseLabel: 'کاغذ کا پس منظر صاف کریں',

    tripAmountLabel: 'ٹرپ رقم',
    settlementStatusLabel: 'ادائیگی کی کیفیت',
    paidSettled: 'ادا شدہ · مکمل',
    unpaidDue: 'غیر ادا شدہ · بقایا',
    paymentCollectionHeading: 'ٹرانسپورٹ ڈیپارٹمنٹ سے ادائیگی',
    reopenUnpaid: 'غیر ادا شدہ کے طور پر کھولیں',
    updateReceivedBtn: 'وصول رقم اپ ڈیٹ کریں',
    markFullPaidBtn: 'مکمل ادا شدہ کریں',
    paidLockNote:
      'یہ ٹرپ ادا شدہ ہے۔ رقم یا تفصیل بدلنے کے لیے غیر ادا شدہ کے طور پر دوبارہ کھولیں۔',
    mokhalphaDetailsHeading: 'مخالفة کی تفصیلات',
    dispatchNotesHeading: 'ڈسپیچ نوٹس',
    scannedDocHeading: 'منسلک دستاویز · A4',
    downloadA4Jpeg: 'A4 JPEG ڈاؤن لوڈ',
    downloadPdfDoc: 'PDF ڈاؤن لوڈ',
    convertToHdScan: 'HD اسکین میں بدلیں',
    loadingScanText: 'اسکین دستاویز لوڈ ہو رہی ہے...',
    noScanAttached: 'اس ٹرپ کے ساتھ کوئی اسکین منسلک نہیں۔',
    confirmDeleteQuestion: 'مستقل حذف کریں؟',
    confirmDeleteBtn: 'حذف کی تصدیق',
    deletingBtn: 'حذف ہو رہا ہے...',
    deleteBtn: 'حذف کریں',
    editTripBtn: 'ٹرپ ترمیم',

    reportsHeading: 'ٹرانسپورٹ ادائیگی اور مخالفة رپورٹس',
    reportsSubheading:
      'ادا شدہ یا بقایا ٹرپس فلٹر کریں اور JPEG، PDF یا واٹس ایپ کے ذریعے بھیجیں۔',
    allTripsTab: 'تمام ٹرپس',
    paidOnlyTab: 'صرف ادا شدہ',
    unpaidOnlyTab: 'صرف بقایا',
    fromDate: 'تاریخ سے',
    toDate: 'تاریخ تک',
    includeScansPdf: 'PDF میں اسکین دستاویزات شامل کریں',
    downloadJpegReport: 'JPEG رپورٹ ڈاؤن لوڈ',
    downloadPdfReport: 'PDF رپورٹ ڈاؤن لوڈ',
    shareReport: 'رپورٹ شیئر کریں',
    sendWhatsApp: 'واٹس ایپ پر بھیجیں',
    copyText: 'متن کاپی کریں',
    copiedText: 'کاپی ہو گیا',
    statementPreview: 'اسٹیٹمنٹ پیش نظارہ',
    noMatchingReports: 'منتخب کردہ فلٹر میں کوئی ٹرپ نہیں ملا۔',
    settledTripsCount: 'مکمل ٹرپس',
    unpaidTripsCount: 'بقایا ٹرپس',
    includedBreakdown: 'اسٹیٹمنٹ میں شامل',

    settingsHeading: 'سیٹنگز اور پروفائل',
    settingsSubheading:
      'زبان منتخب کریں، ٹرک یا ڈرائیور کی تصویر اپ لوڈ کریں اور کلاؤڈ بیک اپ سنبھالیں۔',
    sectionBannerTitle: 'فلیٹ بینر تصویر اور نام',
    sectionBannerDesc: 'اپنی ٹرک تصویر اپ لوڈ کریں یا ہیڈر بینر کا نام تبدیل کریں۔',
    uploadOwnImage: 'اپنی تصویر اپ لوڈ کریں',
    deleteImage: 'تصویر حذف کریں',
    fleetBannerNameLabel: 'فلیٹ / بینر نام',
    btnReset: 'ری سیٹ',
    btnDeleteName: 'نام حذف کریں',
    sectionScrollingTruckTitle: 'چلتا ہوا 3D فلیٹ بیڈ ٹرک (ہیڈر روڈ)',
    sectionScrollingTruckDesc:
      'ہیڈر روڈ پر بائیں سے دائیں چلنے کے لیے اپنی ٹرک تصویر یا GIF اپ لوڈ کریں۔',
    default3dTruckActive: 'ڈیفالٹ 3D فلیٹ بیڈ ٹرک فعال ہے',
    uploadScrollingTruckBtn: 'چلتے ٹرک کی تصویر / GIF اپ لوڈ کریں',
    resetDefault3dTruckBtn: 'ڈیفالٹ 3D ٹرک بحال کریں',
    sectionDriverTitle: 'ڈرائیور تصویر اور ٹرک کی تفصیلات',
    sectionDriverDesc: 'رپورٹس کے لیے ڈرائیور کی تصویر اور ٹرانسپورٹ تفصیلات سیٹ کریں۔',
    uploadDriverPhoto: 'ڈرائیور تصویر اپ لوڈ',
    deletePhoto: 'تصویر حذف کریں',
    driverNameLabel: 'ڈرائیور کا نام',
    truckPlateLabel: 'ٹرک نمبر پلیٹ',
    transportCompanyLabel: 'ٹرانسپورٹ کمپنی / ڈیپارٹمنٹ',
    mobileNumberLabel: 'موبائل نمبر',
    saveSettingsBtn: 'سیٹنگز محفوظ کریں',
    sectionCloudTitle: 'کلاؤڈ بیک اپ اور اکاؤنٹ',
    sectionCloudDesc: 'گوگل کلاؤڈ سنک، اکاؤنٹ تبدیلی یا لاگ آؤٹ منیج کریں۔',
    switchGoogleAccountBtn: 'Google اکاؤنٹ تبدیل کریں',
    exitLocalSessionBtn: 'مقامی سیشن بند کریں',
    uploadingText: 'اپ لوڈ ہو رہا ہے...',
    settingsLockedTitle: 'سیٹنگز محفوظ اور لاک ہیں',
    settingsLockedDesc:
      'محفوظ ہونے کے بعد غلطی سے تبدیلی روکنے کے لیے سیٹنگز لاک ہیں۔ تبدیلی کے لیے Edit یا صاف کرنے کے لیے Delete دبائیں۔',
    settingsEditingTitle: 'ایڈٹ موڈ فعال ہے',
    settingsEditingDesc:
      'بینر، چلتا ٹرک یا ڈرائیور کی تفصیل تبدیل کریں اور لاک کرنے کے لیے سیٹنگز محفوظ کریں دبائیں۔',
    btnEditSettings: 'Edit (ترمیم)',
    btnDeleteSettings: 'Delete (حذف)',
    confirmDeleteSettingsQuestion: 'تمام محفوظ سیٹنگز اور تصاویر حذف کریں؟',
    settingsDeletedNotice: 'محفوظ سیٹنگز حذف کر کے ڈیفالٹ پر بحال کر دی گئیں۔',
    settingsSavedLockedNotice: 'سیٹنگز محفوظ اور لاک ہو گئیں۔ تبدیلی کے لیے کسی بھی وقت Edit دبائیں۔',
    lockedBadge: 'لاک',
    readySaveNotice: 'تبدیلی تیار ہے — محفوظ اور لاک کرنے کے لیے سیٹنگز محفوظ کریں دبائیں۔',

    profileModalTitle: 'ڈرائیور اور ٹرک پروفائل',
    saveProfileBtn: 'پروفائل محفوظ کریں',

    installAppBtn: 'ایپ انسٹال کریں',
    installMobileAppTitle: 'موبائل ایپ (اینڈرائیڈ اور آئی فون)',
    installMobileAppDesc:
      'فل اسکرین موبائل استعمال، کیمرہ اسکیننگ اور آف لائن سہولت کے لیے My Fleet Manager کو اپنے فون کی ہوم اسکرین پر انسٹال کریں۔',
    mobileAppInstalledBadge: 'موبائل ایپ انسٹال اور فعال ہے',
    openInstallGuideBtn: 'موبائل ایپ انسٹال کریں',
    offlineBannerText: 'آف لائن موڈ — محفوظ کردہ ڈیٹا استعمال ہو رہا ہے۔',
    tabTrips: 'ٹرپس',
    tabFines: 'مخالفة',
    tabScan: 'اسکین',
    tabReports: 'رپورٹس',
    tabSettings: 'سیٹنگز',

    biometricHeading: 'بایومیٹرک لاگ ان (FaceID / فنگر پرنٹ)',
    biometricSetupDesc: 'فوری 1-ٹیپ لاگ ان کے لیے اس ڈیوائس پر FaceID یا فنگر پرنٹ رجسٹر کریں۔',
    biometricReadyDesc: 'محفوظ لاگ ان کے لیے اپنے فون کا FaceID یا فنگر پرنٹ تصدیق کریں۔',
    biometricSignInBtn: 'FaceID / فنگر پرنٹ سے سائن ان کریں',
    biometricUnlockBtn: 'FaceID / فنگر پرنٹ سے ان لاک کریں',
    biometricSetupBtn: 'FaceID / فنگر پرنٹ سیٹ کریں',
    biometricRegisteringBtn: 'بایومیٹرک سیٹ ہو رہا ہے...',
    biometricVerifyingBtn: 'FaceID / فنگر پرنٹ کا انتظار ہے...',
    biometricVerifiedBadge: 'بایومیٹرک تصدیق شدہ',
    biometricLockBtn: 'ایپ لاک کریں',
    biometricLockedTitle: 'ایپ بایومیٹرک سے لاک ہے',
    biometricLockedSubtitle: 'اپنے ٹرپس، اسکینز اور کھاتہ دیکھنے کے لیے FaceID یا فنگر پرنٹ سے تصدیق کریں۔',
    biometricNotSupported: 'اس براؤزر یا ڈیوائس پر بایومیٹرک سہولت دستیاب نہیں ہے۔',
    biometricIframeNotice: 'پریویو فریم نے بایومیٹرک پرامپٹ کو بلاک کر دیا۔ FaceID / فنگر پرنٹ کے لیے نئے ٹیب میں کھولیں یا موبائل ایپ انسٹال کریں۔',
    biometricSectionTitle: 'بایومیٹرک سیکیورٹی (FaceID / فنگر پرنٹ)',
    biometricSectionDesc: 'تیز اور محفوظ لاگ ان اور ایپ لاک کے لیے WebAuthn پاسکیز استعمال کریں۔',
    biometricEnrolledLabel: 'بایومیٹرک پاسکی فعال ہے',
    biometricNotEnrolledLabel: 'اس ڈیوائس پر سیٹ نہیں ہے',
    biometricRequireOnOpenLabel: 'ایپ کھولنے پر FaceID / فنگر پرنٹ لازمی کریں',
    biometricRequireOnOpenDesc: 'ہر بار ایپ کھولنے پر اپنے فلیٹ کھاتے کو بایومیٹرک لاک سے محفوظ رکھیں۔',
    biometricAddPasskeyBtn: 'FaceID / فنگر پرنٹ رجسٹر کریں',
    biometricRemovePasskeyBtn: 'پاسکی ہٹائیں',
    biometricLastUsedLabel: 'آخری تصدیق',
    biometricDriverNamePlaceholder: 'اس ڈیوائس کے لیے ڈرائیور کا نام (اختیاری)',
    biometricOrDivider: 'یا اس کے ساتھ جاری رکھیں',
    biometricCloudReconnectBtn: 'Google کلاؤڈ سنک کریں',

    handoverDone: 'جمع ہو گیا',
    handoverPending: 'باقی ہے',
    markHandoverLabel: 'ڈیلیوری نوٹ ٹرانسپورٹ ڈیپارٹمنٹ کو جمع کر دیا',
    markHandoverHint: 'ادائیگی وصولی کے لیے ڈیلیوری نوٹ ٹرانسپورٹ ڈیپارٹمنٹ میں جمع کرانے پر ٹک لگائیں۔',
    handoverDateLabel: 'ہینڈ اوور کی تاریخ',
    bulkHandoverBtn: 'ٹرانسپورٹ ڈیپارٹمنٹ کو ہینڈ اوور کریں',
    bulkClearHandoverBtn: 'ہینڈ اوور ہٹائیں',
    bulkSelectAll: 'سب منتخب کریں',
    bulkSelectPending: 'باقی ڈیلیوری نوٹس منتخب کریں',
    bulkClearSelection: 'انتخاب صاف کریں',
    selectedCountWord: 'منتخب',
    handoverSavedNotice: 'ٹرانسپورٹ ڈیپارٹمنٹ کے لیے ڈیلیوری نوٹ ہینڈ اوور اسٹیٹس اپ ڈیٹ ہو گیا۔',
    statementHandoverHint: 'اسٹیٹمنٹ لسٹ میں کسی بھی ٹرپ پر ✓ دبا کر ڈیلیوری نوٹ ہینڈ اوور مارک کریں۔',
    handedCountLabel: 'ڈیلیوری نوٹس جمع',
    dnHandoverShort: 'ہینڈ اوور',

    tabDiesel: 'ڈیزل',
    dieselHeading: 'ڈیزل حساب (ملا اور باقی)',
    dieselSubheading: 'حساب رکھیں کہ کتنا ڈیزل ملا ہے اور کتنا ڈیزل ابھی لینا باقی ہے۔',
    addDieselBtn: 'ڈیزل اندراج شامل کریں',
    editDieselTitle: 'ڈیزل اندراج ترمیم',
    newDieselTitle: 'نیا ڈیزل حساب اندراج',
    dieselModalSubtitle: 'کل ڈیزل، ملا ہوا ڈیزل اور لینے والا باقی ڈیزل درج کریں۔',
    dieselTotalCardLabel: 'کل ڈیزل حساب',
    dieselReceivedCardLabel: 'ڈیزل ملا',
    dieselRemainingCardLabel: 'باقی لینا ہے',
    dieselLitersCardLabel: 'ڈیزل مقدار (لیٹر)',
    dieselTotalSub: 'کل منظور شدہ یا بل ڈیزل',
    dieselReceivedSub: 'اب تک وصول شدہ ڈیزل',
    dieselRemainingSub: 'کمپنی / پمپ سے لینا باقی',
    dieselLitersSub: 'ملا اور باقی لیٹر',
    dieselSearchPlaceholder: 'پمپ، روٹ، ڈیلیوری نمبر یا نوٹ تلاش کریں...',
    dieselFilterAll: 'سب',
    dieselFilterPending: 'باقی ہے',
    dieselFilterSettled: 'پورا ملا',
    dieselEmptyTitle: 'ابھی کوئی ڈیزل اندراج نہیں ہے',
    dieselEmptyHint: 'کتنا ڈیزل ملا اور کتنا باقی ہے یہ ریکارڈ کرنے کے لیے "ڈیزل اندراج شامل کریں" دبائیں۔',
    dieselColDate: 'تاریخ',
    dieselColStation: 'پمپ / روٹ',
    dieselColTripRef: 'ٹرپ نمبر',
    dieselColMethod: 'طریقہ',
    dieselColTotal: 'کل (SAR)',
    dieselColReceived: 'ملا (SAR)',
    dieselColRemaining: 'باقی (SAR)',
    dieselColLiters: 'لیٹر',
    dieselColStatus: 'حیثیت',
    dieselColActions: 'عمل',
    dieselStatusPending: 'باقی ہے',
    dieselStatusSettled: 'پورا ملا',
    dieselMethodCompanyPump: 'کمپنی پمپ',
    dieselMethodCash: 'نقد (کیش)',
    dieselMethodCard: 'فیول کارڈ',
    dieselMethodPocket: 'اپنی جیب سے',
    dieselFieldDate: 'تاریخ',
    dieselFieldStation: 'پمپ کا نام / روٹ',
    dieselFieldStationPlaceholder: 'مثلاً الدریس ریاض، ساسکو دمام...',
    dieselFieldDeliveryNo: 'ڈیلیوری نمبر (اختیاری)',
    dieselFieldDeliveryPlaceholder: 'ڈیلیوری نمبر لکھیں یا منتخب کریں',
    dieselFieldMethod: 'ادائیگی / ڈیزل طریقہ',
    dieselFieldTotalAmount: 'کل ڈیزل رقم (SAR)',
    dieselFieldReceivedAmount: 'کتنا ڈیزل ملا (SAR)',
    dieselFieldRemainingAmount: 'کتنا باقی ہے لینا (SAR)',
    dieselFieldTotalLiters: 'کل لیٹر (اختیاری)',
    dieselFieldReceivedLiters: 'ملے ہوئے لیٹر (اختیاری)',
    dieselFieldOdometer: 'میٹر کلومیٹر (اختیاری)',
    dieselFieldStatus: 'حساب کی حیثیت',
    dieselFieldNotes: 'نوٹس / پرچی نمبر (اختیاری)',
    dieselFieldNotesPlaceholder: 'پمپ رسید نمبر یا تفصیل...',
    dieselSaveBtn: 'ڈیزل حساب محفوظ کریں',
    dieselUpdateBtn: 'تبدیلی محفوظ کریں',
    dieselMarkFullBtn: 'پورا ملا کریں',
    dieselReceiveMoreBtn: 'وصولی / ترمیم',
    dieselReopenBtn: 'باقی کے طور پر کھولیں',
    dieselLockedNotice: 'یہ ڈیزل حساب مکمل ہو چکا ہے۔ تبدیلی کے لیے دوبارہ کھولیں۔',
    dieselAddPartialLabel: 'ملا ہوا ڈیزل شامل کریں',
    dieselQuickAddAmount: 'ابھی ملی رقم (SAR)',
    dieselQuickAddLiters: 'ابھی ملے لیٹر',
    dieselApplyReceiveBtn: 'وصولی میں شامل کریں',
    dieselExportJpeg: 'ڈیزل JPEG',
    dieselExportPdf: 'ڈیزل PDF',
    dieselShareBtn: 'حساب شیئر کریں',
    dieselWhatsAppBtn: 'واٹس ایپ پر بھیجیں',
    dieselSavedNotice: 'ڈیزل حساب محفوظ ہو گیا۔',
    dieselDeletedNotice: 'ڈیزل اندراج حذف ہو گیا۔',
    dieselNoMatchHint: 'تلاش صاف کریں یا فلٹر تبدیل کریں۔',
    dieselLitersShort: 'لیٹر',
    addManualDieselBtn: 'دستی ڈیزل درج کریں',
    dieselAutoUpdateTitle: 'ڈیزل لیجر خودکار اپ ڈیٹ',
    dieselAutoUpdateDesc: 'ہر ٹرپ محفوظ یا تبدیل کرنے پر ڈیزل ریکارڈ خودکار اپ ڈیٹ ہوتا رہے گا، اور دستی اندراج بھی ہر وقت ممکن ہے۔',
    dieselAutoEnabledLabel: 'ٹرپ پر خودکار ڈیزل اپ ڈیٹ',
    dieselAutoLocalSar: 'لوکل ڈیفالٹ (SAR)',
    dieselAutoLocalLiters: 'لوکل ڈیفالٹ (لیٹر)',
    dieselAutoIntlSar: 'انٹرنیشنل ڈیفالٹ (SAR)',
    dieselAutoIntlLiters: 'انٹرنیشنل ڈیفالٹ (لیٹر)',
    dieselAutoDefaultMode: 'ڈیفالٹ ڈیزل طریقہ',
    dieselSyncTripsBtn: 'ٹرپس سے ڈیزل سنک کریں',
    dieselSyncingBtn: 'سنک ہو رہا ہے...',
    dieselSourceAll: 'تمام اندراجات',
    dieselSourceAuto: 'خودکار (ٹرپ)',
    dieselSourceManual: 'دستی',
    dieselSourceAutoTag: 'خودکار',
    dieselSourceManualTag: 'دستی',
    dieselQuickReceiveBtn: '+ وصولی',
    dieselScanReceiptBtn: 'ڈیزل پرچی اسکین (AI آٹو فل)',
    dieselScanningReceiptBtn: 'ڈیزل پرچی پڑھی جا رہی ہے...',
    dieselReceiptFilledNotice: 'فیول پرچی کی تفصیل خودکار بھر دی گئی ہے۔ محفوظ کرنے سے پہلے چیک کریں۔',
    tripDieselSectionTitle: 'خودکار ڈیزل الاؤنس اپ ڈیٹ',
    tripDieselAutoHint: 'ٹرپ محفوظ کرنے پر ڈیزل لیجر میں خودکار اندراج شامل یا اپ ڈیٹ ہو جائے گا۔',
    tripDieselAmountLabel: 'ڈیزل رقم (SAR)',
    tripDieselLitersLabel: 'ڈیزل لیٹر (L)',
    dieselQuickCardTitle: 'ڈیزل کھاتہ بیلنس',
    dieselOpenSectionBtn: 'ڈیزل سیکشن کھولیں',

    colDieselHisab: 'ڈیزل حساب',
    colCombinedStatus: 'ٹرپ اور ڈیزل اسٹیٹس',
    filterDieselPending: 'ڈیزل باقی',
    filterDieselSettled: 'ڈیزل مکمل',
    dieselNotAdded: 'شامل نہیں',
    addDieselForTripBtn: '+ ڈیزل شامل کریں',
    settleDieselQuickBtn: 'ڈیزل مکمل کریں',
    tripLabelShort: 'ٹرپ',
    dieselLabelShort: 'ڈیزل',
    tripDieselStationLabel: 'فیول پمپ / روٹ',
    tripDieselReceivedLabel: 'وصول شدہ ڈیزل (SAR)',
    tripDieselReceivedLitersLabel: 'وصول شدہ لیٹر (L)',
    tripDieselRemainingLabel: 'ڈیزل بیلنس',
    drawerDieselHeading: 'ڈیزل اکاؤنٹ اور اسٹیٹس',
    drawerNoDieselDesc: 'اس ٹرپ کے لیے ابھی تک ڈیزل ریکارڈ درج نہیں کیا گیا۔',
  },

  hi: {
    appBrand: 'My Fleet Manager',
    appSubtitle: 'सऊदी फ्रेट डॉक्यूमेंट स्कैनर और पेमेंट लेजर',
    loadingWorkspace: 'अकाउंट वर्कस्पेस लोड हो रहा है...',
    signInWithGoogle: 'Google से साइन इन करें',
    connecting: 'कनेक्ट हो रहा है...',
    signInHeading: 'अपने ड्राइवर अकाउंट में साइन इन करें',
    signInDesc:
      'हर Google अकाउंट के लिए अलग प्राइवेट ट्रांसपोर्ट खाता खुलता है जिसमें A4 डॉक्यूमेंट स्कैन, ट्रिप बैलेंस, मुखालफा रिकॉर्ड और क्लाउड बैकअप होता है।',
    continueGoogle: 'Google अकाउंट से जारी रखें',
    openingGoogle: 'Google साइन-इन खुल रहा है...',
    startGuest: 'नया लोकल सेशन शुरू करें (बिना क्लाउड बैकअप)',
    ksaTransportTag: 'KSA ट्रांसपोर्ट लॉजिस्टिक्स',
    privateCloudDesc: 'हर ड्राइवर के लिए प्राइवेट क्लाउड अकाउंट',
    languageLabel: 'ऐप की भाषा',
    languageDesc: 'अपनी पसंदीदा भाषा चुनें (English, Arabic, Urdu, या Hindi)।',

    navTripsLedger: 'ट्रिप्स लेजर',
    navDieselHisab: 'डीजल हिसाब',
    navMokhalphaLog: 'मुखालफा लॉग',
    navReportsExport: 'रिपोर्ट और एक्सपोर्ट',
    navSettings: 'सेटिंग्स',
    navSettingsProfile: 'सेटिंग्स और प्रोफाइल',
    navAboutUs: 'हमारे बारे में',
    navContactUs: 'संपर्क करें',
    navPrivacyPolicy: 'गोपनीयता नीति',
    navDisclaimer: 'अस्वीकरण',
    navTerms: 'नियम एवं शर्तें',
    navSitemap: 'साइटमैप',
    backToHomeBtn: 'वापस',
    allPages: 'सभी पेज',
    scanAndLogTrip: 'स्कैन और ट्रिप जोड़ें',

    transportDeptNotSet: 'ट्रांसपोर्ट विभाग सेट नहीं',
    noPlate: 'प्लेट नंबर नहीं',
    cloudSynced: 'क्लाउड · सिंक है',
    cloudLocal: 'क्लाउड · लोकल',
    signInForCloud: 'क्लाउड बैकअप के लिए साइन इन करें',
    switchBtn: 'बदलें',
    signOutBtn: 'साइन आउट',
    signInBtn: 'साइन इन',
    exitBtn: 'बाहर निकलें',

    tripsHeading: 'ट्रांसपोर्ट ट्रिप्स और पेमेंट लेजर',
    tripsSubheading:
      'डिलीवरी नंबर, सऊदी रूट, प्राप्त राशि और ट्रांसपोर्ट विभाग की बकाया राशि का हिसाब रखें।',
    mokhalphaHeading: 'मुखालफा चालान लॉग',
    mokhalphaSubheading: 'ट्रिप हिसाब के साथ ट्रैफिक और ट्रांसपोर्ट चालान ट्रैक करें।',
    exportJpeg: 'JPEG डाउनलोड',
    exportPdf: 'PDF डाउनलोड',
    share: 'शेयर करें',
    totalTripValue: 'कुल ट्रिप राशि',
    amountReceived: 'प्राप्त राशि',
    remainingDept: 'बकाया (ट्रांसपोर्ट विभाग)',
    pendingCollection: 'विभाग से बकाया वसूली',
    mokhalphaFines: 'मुखालफा जुर्माना',
    loggedViolations: 'दर्ज ट्रैफिक व रूट चालान',
    searchPlaceholder: 'डिलीवरी नंबर, शहर या मुखालफा खोजें...',
    filterAll: 'सभी',
    filterPaid: 'भुगतान हो गया',
    filterUnpaid: 'बकाया',
    scopeAll: 'सभी रूट',
    scopeLocal: 'लोकल (KSA)',
    scopeInternational: 'इंटरनेशनल',
    noTripsYet: 'अभी तक कोई ट्रिप दर्ज नहीं है',
    noMatchingRecords: 'आपके फ़िल्टर से कोई रिकॉर्ड मेल नहीं खाता',
    emptyTripsHint:
      'अपनी पहली डिलीवरी स्लिप या मुखालफा रसीद स्कैन करने के लिए ऊपर "स्कैन और ट्रिप जोड़ें" पर क्लिक करें।',
    emptyFilterHint: 'खोज साफ़ करें या भुगतान/बकाया फ़िल्टर बदलकर देखें।',
    colDate: 'लोडिंग की तारीख',
    colOffLoadingDate: 'अनलोडिंग की तारीख',
    colHandover: 'DN हैंडओवर',
    colDeliveryNo: 'डिलीवरी नं.',
    colRoute: 'रूट',
    colScope: 'ट्रिप प्रकार',
    colTripAmt: 'ट्रिप राशि',
    colReceived: 'मिला',
    colRemaining: 'बकाया',
    colMokhalpha: 'मुखालफा',
    colStatus: 'स्थिति',
    colAttachment: 'अटैचमेंट',
    colActions: 'कार्रवाई',
    statusPaid: 'भुगतान',
    statusUnpaid: 'बकाया',
    btnScan: 'देखें',
    btnMarkPaid: 'भुगतान मार्क करें',
    attachmentPdf: 'PDF फाइल',
    attachmentScan: 'A4 स्कैन',
    attachmentLoading: 'अटैचमेंट',
    tapToViewAttachment: 'अटैचमेंट देखने के लिए टैप करें',
    tripCountWord: 'ट्रिप',
    paidTotalWord: 'कुल भुगतान',
    tripAmtShort: 'ट्रिप राशि',
    receivedShort: 'मिला',
    remainingShort: 'बकाया',

    modalNewTitle: 'डॉक्यूमेंट स्कैन और ट्रिप दर्ज करें',
    modalEditTitle: 'ट्रिप संपादित करें',
    modalSubtitle:
      'डिलीवरी नोट या मुखालफा स्लिप की फोटो या PDF अपलोड/स्कैन करें, रूट और रकम जांचें व सेव करें।',
    camScannerHeading: 'CamScanner · A4 पोर्ट्रेट',
    btnCleanHd: 'क्लीन HD',
    btnCrop: 'क्रॉप',
    btnSecondPage: '+ दूसरा पेज',
    camHdTitle: 'CamScanner HD और PDF अपलोड',
    camHdDesc:
      'कैमरे से फोटो लें या फोटो / PDF डॉक्यूमेंट अपलोड करें — साफ स्कैन, AI ऑटो-फिल और क्लाउड सेव के लिए।',
    openCamera: 'कैमरा खोलें',
    rescanCamera: 'फिर से स्कैन करें',
    uploadPhoto: 'फोटो / PDF अपलोड',
    cancelCamera: 'कैमरा बंद करें',
    captureDocument: 'फोटो कैप्चर करें',
    captureSecondPage: 'दूसरा पेज कैप्चर करें',
    autoFillBtn: 'AI से ऑटो-फिल और कैटेगरी चुनें',
    autoCategorizingBtn: 'AI से पढ़ा जा रहा है...',
    aiAnalyzingBanner:
      'Gemini AI से डिलीवरी नोट पढ़कर Trip From, Trip To और Trip Amount भरा जा रहा है...',
    aiFilledTag: 'AI द्वारा भरा गया',
    lockedPaidBanner:
      'यह ट्रिप Paid है। रूट, राशि या मुखालफा बदलने के लिए अनलॉक करें।',
    unlockTripBtn: 'अनलॉक करें',
    unlockingBtn: 'अनलॉक हो रहा है...',
    fieldDate: 'लोडिंग की तारीख',
    fieldOffLoadingDate: 'अनलोडिंग की तारीख',
    fieldDeliveryNo: 'डिलीवरी / बिल्टी नंबर',
    fieldTripFrom: 'कहाँ से (Trip From)',
    fieldTripTo: 'कहाँ तक (Trip To)',
    fieldTripScope: 'ट्रिप रूट का प्रकार',
    tripScopeLocalHint: 'सऊदी अरब के अंदर लोकल रूट (रियाद, जेद्दा, दम्माम आदि)',
    tripScopeInternationalHint: 'इंटरनेशनल / GCC क्रॉस-बॉर्डर रूट (दुबई, बहरीन, कतर, ओमान, जॉर्डन आदि)',
    fieldTripAmount: 'कुल ट्रिप राशि (SAR)',
    fieldAmountReceived: 'प्राप्त राशि (SAR)',
    fieldRemainingDept: 'बकाया (ट्रांसपोर्ट विभाग)',
    paymentStatusLabel: 'पेमेंट स्थिति',
    paymentStatusHint: 'पूरी राशि मिलने पर Paid चुनें।',
    fieldMokhalphaDetails: 'मुखालफा विवरण (ट्रैफिक चालान)',
    fieldMokhalphaAmount: 'मुखालफा जुर्माना (SAR)',
    fieldNotes: 'नोट्स (वैकल्पिक)',
    remainingToCollect: 'बकाया वसूली:',
    btnCancel: 'रद्द करें',
    btnSaveChanges: 'बदलाव सेव करें',
    btnSaveTripScan: 'ट्रिप और स्कैन सेव करें',
    btnSaving: 'सेव हो रहा है...',

    stepCropTitle: 'स्टेप 1 · स्मार्ट क्रॉप',
    stepEnhanceTitle: 'स्टेप 2 · CamScanner क्लीन HD',
    btnAuto: 'ऑटो',
    btnAll: 'पूरा',
    btnCompare: 'तुलना',
    btnCleanShadows: 'परछाई हटाएं',
    btnTune: 'एडजस्ट',
    btnErase: 'मिटाएं',
    btnMark: 'हाइलाइट',
    btnNextEnhance: 'आगे · क्लीन HD A4',
    btnSaveA4Scan: 'A4 स्कैन सेव करें',
    cleaningWait: 'A4 साफ और स्पष्ट हो रहा है...',
    resetDefaults: 'रीसेट करें',
    sharpnessLabel: 'शार्पनेस',
    brightnessLabel: 'ब्राइटनेस',
    contrastLabel: 'कंट्रास्ट',
    denoiseLabel: 'कागज़ का बैकग्राउंड साफ करें',

    tripAmountLabel: 'ट्रिप राशि',
    settlementStatusLabel: 'भुगतान स्थिति',
    paidSettled: 'भुगतान पूरा',
    unpaidDue: 'बकाया बाकी',
    paymentCollectionHeading: 'ट्रांसपोर्ट विभाग से पेमेंट वसूली',
    reopenUnpaid: 'Unpaid के रूप में खोलें',
    updateReceivedBtn: 'प्राप्त राशि अपडेट करें',
    markFullPaidBtn: 'पूरा भुगतान मार्क करें',
    paidLockNote:
      'यह डिलीवरी Paid है। राशि या विवरण बदलने के लिए इसे Unpaid के रूप में दोबारा खोलें।',
    mokhalphaDetailsHeading: 'मुखालफा / चालान विवरण',
    dispatchNotesHeading: 'डिस्पैच नोट्स',
    scannedDocHeading: 'अटैच किया गया डॉक्यूमेंट · A4',
    downloadA4Jpeg: 'A4 JPEG डाउनलोड',
    downloadPdfDoc: 'PDF डाउनलोड',
    convertToHdScan: 'HD स्कैन में बदलें',
    loadingScanText: 'स्कैन डॉक्यूमेंट लोड हो रहा है...',
    noScanAttached: 'इस ट्रिप से कोई स्कैन जुड़ा नहीं है।',
    confirmDeleteQuestion: 'हमेशा के लिए हटाएं?',
    confirmDeleteBtn: 'हटाने की पुष्टि करें',
    deletingBtn: 'हटाया जा रहा है...',
    deleteBtn: 'हटाएं',
    editTripBtn: 'ट्रिप संपादित करें',

    reportsHeading: 'ट्रांसपोर्ट पेमेंट और मुखालफा रिपोर्ट',
    reportsSubheading:
      'Paid, Unpaid या सभी ट्रिप्स फ़िल्टर करें और JPEG, PDF या WhatsApp द्वारा भेजें।',
    allTripsTab: 'सभी ट्रिप्स',
    paidOnlyTab: 'केवल भुगतान',
    unpaidOnlyTab: 'केवल बकाया',
    fromDate: 'शुरुआती तारीख',
    toDate: 'अंतिम तारीख',
    includeScansPdf: 'PDF में स्कैन किए गए डॉक्यूमेंट शामिल करें',
    downloadJpegReport: 'JPEG रिपोर्ट डाउनलोड',
    downloadPdfReport: 'PDF रिपोर्ट डाउनलोड',
    shareReport: 'रिपोर्ट शेयर करें',
    sendWhatsApp: 'WhatsApp पर भेजें',
    copyText: 'टेक्स्ट कॉपी करें',
    copiedText: 'कॉपी हो गया',
    statementPreview: 'स्टेटमेंट प्रीव्यू',
    noMatchingReports: 'चुनी गई स्थिति या तारीख में कोई ट्रिप नहीं है।',
    settledTripsCount: 'पूर्ण ट्रिप्स',
    unpaidTripsCount: 'बकाया ट्रिप्स',
    includedBreakdown: 'रिपोर्ट विवरण में शामिल',

    settingsHeading: 'सेटिंग्स और प्रोफाइल',
    settingsSubheading:
      'भाषा चुनें, ट्रक या ड्राइवर फोटो अपलोड करें, बैनर नाम बदलें और क्लाउड बैकअप संभालें।',
    sectionBannerTitle: 'फ्लीट बैनर फोटो और नाम',
    sectionBannerDesc: 'अपनी ट्रक फोटो अपलोड करें या हेडर बैनर का नाम बदलें।',
    uploadOwnImage: 'अपनी फोटो अपलोड करें',
    deleteImage: 'फोटो हटाएं',
    fleetBannerNameLabel: 'फ्लीट / बैनर नाम',
    btnReset: 'रीसेट',
    btnDeleteName: 'नाम हटाएं',
    sectionScrollingTruckTitle: 'चलता हुआ 3D फ्लैटबेड ट्रक (हेडर रोड)',
    sectionScrollingTruckDesc:
      'हेडर रोड पर बाएँ से दाएँ चलने के लिए अपनी ट्रक फोटो या GIF अपलोड करें।',
    default3dTruckActive: 'डिफ़ॉल्ट 3D फ्लैटबेड ट्रक चालू है',
    uploadScrollingTruckBtn: 'चलते ट्रक की फोटो / GIF अपलोड करें',
    resetDefault3dTruckBtn: 'डिफ़ॉल्ट 3D ट्रक वापस लाएं',
    sectionDriverTitle: 'ड्राइवर फोटो और ट्रक विवरण',
    sectionDriverDesc: 'रिपोर्ट पर दिखने वाली ड्राइवर फोटो और वाहन जानकारी सेट करें।',
    uploadDriverPhoto: 'ड्राइवर फोटो अपलोड करें',
    deletePhoto: 'फोटो हटाएं',
    driverNameLabel: 'ड्राइवर का नाम',
    truckPlateLabel: 'ट्रक प्लेट नंबर',
    transportCompanyLabel: 'ट्रांसपोर्ट कंपनी / विभाग',
    mobileNumberLabel: 'मोबाइल नंबर',
    saveSettingsBtn: 'सेटिंग्स सेव करें',
    sectionCloudTitle: 'क्लाउड बैकअप और अकाउंट',
    sectionCloudDesc: 'Google क्लाउड सिंक, अकाउंट बदलें या साइन आउट मैनेज करें।',
    switchGoogleAccountBtn: 'Google अकाउंट बदलें',
    exitLocalSessionBtn: 'लोकल सेशन बंद करें',
    uploadingText: 'अपलोड हो रहा है...',
    settingsLockedTitle: 'सेटिंग्स सेव और लॉक हैं',
    settingsLockedDesc:
      'सेव होने के बाद गलती से बदलाव रोकने के लिए सेटिंग्स लॉक हैं। बदलने के लिए Edit दबाएं या हटाने के लिए Delete दबाएं।',
    settingsEditingTitle: 'एडिट मोड चालू है',
    settingsEditingDesc:
      'फ्लीट बैनर, चलता ट्रक या ड्राइवर जानकारी बदलें, फिर लॉक करने के लिए सेटिंग्स सेव करें दबाएं।',
    btnEditSettings: 'Edit (बदलें)',
    btnDeleteSettings: 'Delete (हटाएं)',
    confirmDeleteSettingsQuestion: 'सभी सेव सेटिंग्स और फोटो हटाएं?',
    settingsDeletedNotice: 'सेव की गई सेटिंग्स हटा दी गईं और डिफ़ॉल्ट पर रीसेट कर दी गईं।',
    settingsSavedLockedNotice: 'सेटिंग्स सेव और लॉक हो गईं। बदलाव करने के लिए कभी भी Edit दबाएं।',
    lockedBadge: 'लॉक',
    readySaveNotice: 'अपडेट हो गया — सेव व लॉक करने के लिए सेटिंग्स सेव करें दबाएं।',

    profileModalTitle: 'ड्राइवर और ट्रक प्रोफाइल',
    saveProfileBtn: 'प्रोफाइल सेव करें',

    installAppBtn: 'ऐप इंस्टॉल करें',
    installMobileAppTitle: 'मोबाइल ऐप (Android और iPhone)',
    installMobileAppDesc:
      'फुल-स्क्रीन मोबाइल अनुभव, कैमरा स्कैनिंग और ऑफलाइन सपोर्ट के लिए My Fleet Manager ऐप को अपने फोन की होम स्क्रीन पर इंस्टॉल करें।',
    mobileAppInstalledBadge: 'मोबाइल ऐप इंस्टॉल और सक्रिय है',
    openInstallGuideBtn: 'मोबाइल ऐप इंस्टॉल करें',
    offlineBannerText: 'ऑफ़लाइन मोड — सेव किया गया डेटा उपयोग हो रहा है।',
    tabTrips: 'ट्रिप्स',
    tabFines: 'चालान',
    tabScan: 'स्कैन',
    tabReports: 'रिपोर्ट',
    tabSettings: 'सेटिंग्स',

    biometricHeading: 'बायोमेट्रिक लॉगिन (FaceID / फिंगरप्रिंट)',
    biometricSetupDesc: 'तुरंत 1-टैप लॉगिन के लिए इस डिवाइस पर FaceID या फिंगरप्रिंट सेट करें।',
    biometricReadyDesc: 'सुरक्षित रूप से साइन इन करने के लिए FaceID या फिंगरप्रिंट से सत्यापित करें।',
    biometricSignInBtn: 'FaceID / फिंगरप्रिंट से साइन इन करें',
    biometricUnlockBtn: 'FaceID / फिंगरप्रिंट से अनलॉक करें',
    biometricSetupBtn: 'FaceID / फिंगरप्रिंट सेटअप करें',
    biometricRegisteringBtn: 'बायोमेट्रिक सेट हो रहा है...',
    biometricVerifyingBtn: 'FaceID / फिंगरप्रिंट की प्रतीक्षा...',
    biometricVerifiedBadge: 'बायोमेट्रिक सत्यापित',
    biometricLockBtn: 'ऐप लॉक करें',
    biometricLockedTitle: 'ऐप बायोमेट्रिक से लॉक है',
    biometricLockedSubtitle: 'अपनी ट्रिप्स, स्कैन और लेजर देखने के लिए FaceID या फिंगरप्रिंट से अनलॉक करें।',
    biometricNotSupported: 'इस ब्राउज़र या डिवाइस पर बायोमेट्रिक प्रमाणीकरण उपलब्ध नहीं है।',
    biometricIframeNotice: 'एम्बेडेड प्रीव्यू फ़्रेम ने बायोमेट्रिक प्रॉम्प्ट ब्लॉक किया है। FaceID / फिंगरप्रिंट के लिए ऐप को नए टैब में खोलें या मोबाइल ऐप इंस्टॉल करें।',
    biometricSectionTitle: 'बायोमेट्रिक सुरक्षा (FaceID / फिंगरप्रिंट)',
    biometricSectionDesc: 'तेज़ और हार्डवेयर-सुरक्षित लॉगिन तथा ऐप लॉक के लिए WebAuthn पासकी का उपयोग करें।',
    biometricEnrolledLabel: 'बायोमेट्रिक पासकी सक्रिय है',
    biometricNotEnrolledLabel: 'इस डिवाइस पर सेट नहीं है',
    biometricRequireOnOpenLabel: 'ऐप खोलने पर FaceID / फिंगरप्रिंट मांगें',
    biometricRequireOnOpenDesc: 'हर बार ऐप खोलने पर बायोमेट्रिक लॉक से अपने फ्लीट लेजर को सुरक्षित रखें।',
    biometricAddPasskeyBtn: 'FaceID / फिंगरप्रिंट रजिस्टर करें',
    biometricRemovePasskeyBtn: 'पासकी हटाएं',
    biometricLastUsedLabel: 'अंतिम सत्यापन',
    biometricDriverNamePlaceholder: 'इस डिवाइस के लिए ड्राइवर का नाम (वैकल्पिक)',
    biometricOrDivider: 'या आगे बढ़ें',
    biometricCloudReconnectBtn: 'Google क्लाउड सिंक करें',

    handoverDone: 'हैंडओवर हो गया',
    handoverPending: 'बाकी',
    markHandoverLabel: 'डिलीवरी नोट ट्रांसपोर्ट विभाग को सौंप दिया',
    markHandoverHint: 'पेमेंट प्राप्त करने के लिए ट्रांसपोर्ट विभाग को डिलीवरी नोट जमा करने पर टिक करें।',
    handoverDateLabel: 'हैंडओवर तारीख',
    bulkHandoverBtn: 'ट्रांसपोर्ट विभाग को हैंडओवर करें',
    bulkClearHandoverBtn: 'हैंडओवर हटाएं',
    bulkSelectAll: 'सभी चुनें',
    bulkSelectPending: 'बाकी DN चुनें',
    bulkClearSelection: 'चयन साफ़ करें',
    selectedCountWord: 'चयनित',
    handoverSavedNotice: 'ट्रांसपोर्ट विभाग के लिए डिलीवरी नोट हैंडओवर स्थिति अपडेट हो गई।',
    statementHandoverHint: 'स्टेटमेंट सूची में किसी भी पंक्ति पर ✓ दबाकर डिलीवरी नोट हैंडओवर मार्क करें।',
    handedCountLabel: 'DN हैंडओवर',
    dnHandoverShort: 'DN हैंडओवर',

    tabDiesel: 'डीजल',
    dieselHeading: 'डीजल हिसाब (मिला और बाकी)',
    dieselSubheading: 'ट्रैक करें कि कितना डीजल मिला और कितना डीजल अभी लेना बाकी है।',
    addDieselBtn: 'डीजल एंट्री जोड़ें',
    editDieselTitle: 'डीजल एंट्री बदलें',
    newDieselTitle: 'नया डीजल हिसाब दर्ज करें',
    dieselModalSubtitle: 'कुल डीजल, मिला हुआ डीजल और लेना बाकी हिसाब दर्ज करें।',
    dieselTotalCardLabel: 'कुल डीजल हिसाब',
    dieselReceivedCardLabel: 'कितना डीजल मिला',
    dieselRemainingCardLabel: 'कितना बाकी है लेना',
    dieselLitersCardLabel: 'डीजल मात्रा (लीटर)',
    dieselTotalSub: 'कुल स्वीकृत / बिल डीजल',
    dieselReceivedSub: 'अब तक मिला हुआ डीजल',
    dieselRemainingSub: 'विभाग / पंप से लेना बाकी',
    dieselLitersSub: 'मिला बनाम बाकी लीटर',
    dieselSearchPlaceholder: 'पंप, रूट, डिलीवरी नं. या नोट्स खोजें...',
    dieselFilterAll: 'सभी',
    dieselFilterPending: 'बाकी है',
    dieselFilterSettled: 'पूरा मिला',
    dieselEmptyTitle: 'अभी कोई डीजल एंट्री दर्ज नहीं है',
    dieselEmptyHint: 'कितना डीजल मिला और कितना बाकी है यह दर्ज करने के लिए "डीजल एंट्री जोड़ें" पर क्लिक करें।',
    dieselColDate: 'तारीख',
    dieselColStation: 'पंप / रूट',
    dieselColTripRef: 'ट्रिप नं.',
    dieselColMethod: 'माध्यम',
    dieselColTotal: 'कुल (SAR)',
    dieselColReceived: 'मिला (SAR)',
    dieselColRemaining: 'बाकी (SAR)',
    dieselColLiters: 'लीटर',
    dieselColStatus: 'स्थिति',
    dieselColActions: 'कार्रवाई',
    dieselStatusPending: 'बाकी है',
    dieselStatusSettled: 'पूरा मिला',
    dieselMethodCompanyPump: 'कंपनी पंप',
    dieselMethodCash: 'नकद (Cash)',
    dieselMethodCard: 'फ्यूल कार्ड',
    dieselMethodPocket: 'खुद के पास से',
    dieselFieldDate: 'तारीख',
    dieselFieldStation: 'पंप / स्टेशन / रूट',
    dieselFieldStationPlaceholder: 'जैसे Aldrees रियाद, SASCO दम्मम...',
    dieselFieldDeliveryNo: 'लिंक्ड डिलीवरी नं. (वैकल्पिक)',
    dieselFieldDeliveryPlaceholder: 'डिलीवरी नंबर चुनें या लिखें',
    dieselFieldMethod: 'डीजल / पेमेंट माध्यम',
    dieselFieldTotalAmount: 'कुल डीजल राशि (SAR)',
    dieselFieldReceivedAmount: 'कितना डीजल मिला (SAR)',
    dieselFieldRemainingAmount: 'कितना बाकी है लेना (SAR)',
    dieselFieldTotalLiters: 'कुल लीटर (वैकल्पिक)',
    dieselFieldReceivedLiters: 'मिला लीटर (वैकल्पिक)',
    dieselFieldOdometer: 'ओडोमीटर Km (वैकल्पिक)',
    dieselFieldStatus: 'हिसाब स्थिति',
    dieselFieldNotes: 'नोट्स / पर्ची नं. (वैकल्पिक)',
    dieselFieldNotesPlaceholder: 'पंप रसीद नंबर या विवरण...',
    dieselSaveBtn: 'डीजल हिसाब सेव करें',
    dieselUpdateBtn: 'बदलाव सेव करें',
    dieselMarkFullBtn: 'पूरा मिला मार्क करें',
    dieselReceiveMoreBtn: 'मिला जोड़ें / बदलें',
    dieselReopenBtn: 'बाकी के रूप में खोलें',
    dieselLockedNotice: 'यह डीजल हिसाब पूरा हो चुका है। राशि बदलने के लिए दोबारा खोलें।',
    dieselAddPartialLabel: 'मिला हुआ डीजल जोड़ें',
    dieselQuickAddAmount: 'अभी मिली राशि (SAR)',
    dieselQuickAddLiters: 'अभी मिला लीटर (L)',
    dieselApplyReceiveBtn: 'मिले हुए में जोड़ें',
    dieselExportJpeg: 'डीजल JPEG',
    dieselExportPdf: 'डीजल PDF',
    dieselShareBtn: 'हिसाब शेयर करें',
    dieselWhatsAppBtn: 'WhatsApp पर भेजें',
    dieselSavedNotice: 'डीजल हिसाब सेव हो गया।',
    dieselDeletedNotice: 'डीजल एंट्री हटाई गई।',
    dieselNoMatchHint: 'खोज साफ़ करें या बाकी/पूरा फ़िल्टर बदलें।',
    dieselLitersShort: 'ली.',
    addManualDieselBtn: 'मैनुअल डीजल जोड़ें',
    dieselAutoUpdateTitle: 'डीजल लेजर ऑटो-अपडेट',
    dieselAutoUpdateDesc: 'हर ट्रिप सेव या अपडेट करने पर डीजल लेजर अपने आप अपडेट होता रहेगा, और मैनुअल एंट्री भी कभी भी की जा सकती है।',
    dieselAutoEnabledLabel: 'ट्रिप पर ऑटो-अपडेट चालू',
    dieselAutoLocalSar: 'लोकल डिफ़ॉल्ट (SAR)',
    dieselAutoLocalLiters: 'लोकल डिफ़ॉल्ट (ली.)',
    dieselAutoIntlSar: 'इंटरनेशनल डिफ़ॉल्ट (SAR)',
    dieselAutoIntlLiters: 'इंटरनेशनल डिफ़ॉल्ट (ली.)',
    dieselAutoDefaultMode: 'डिफ़ॉल्ट माध्यम',
    dieselSyncTripsBtn: 'ट्रिप्स से डीजल सिंक करें',
    dieselSyncingBtn: 'सिंक हो रहा है...',
    dieselSourceAll: 'सभी एंट्री',
    dieselSourceAuto: 'ऑटो (ट्रिप)',
    dieselSourceManual: 'मैनुअल',
    dieselSourceAutoTag: 'ऑटो',
    dieselSourceManualTag: 'मैनुअल',
    dieselQuickReceiveBtn: '+ मिला जोड़ें',
    dieselScanReceiptBtn: 'डीजल पर्ची स्कैन (AI ऑटो-फिल)',
    dieselScanningReceiptBtn: 'डीजल पर्ची पढ़ी जा रही है...',
    dieselReceiptFilledNotice: 'डीजल पर्ची की जानकारी भर दी गई है। सेव करने से पहले जांच लें।',
    tripDieselSectionTitle: 'ऑटो-अपडेट डीजल अलाउंस',
    tripDieselAutoHint: 'ट्रिप सेव करने पर डीजल लेजर में अपने आप एंट्री जुड़ या अपडेट हो जाएगी।',
    tripDieselAmountLabel: 'डीजल राशि (SAR)',
    tripDieselLitersLabel: 'डीजल लीटर (L)',
    dieselQuickCardTitle: 'डीजल खाता बैलेंस',
    dieselOpenSectionBtn: 'डीजल सेक्शन खोलें',

    colDieselHisab: 'डीजल हिसाब',
    colCombinedStatus: 'ट्रिप और डीजल स्टेटस',
    filterDieselPending: 'डीजल बाकी',
    filterDieselSettled: 'डीजल पूरा',
    dieselNotAdded: 'दर्ज नहीं',
    addDieselForTripBtn: '+ डीजल जोड़ें',
    settleDieselQuickBtn: 'डीजल पूरा करें',
    tripLabelShort: 'ट्रिप',
    dieselLabelShort: 'डीजल',
    tripDieselStationLabel: 'फ्यूल पंप / रूट',
    tripDieselReceivedLabel: 'मिला डीजल (SAR)',
    tripDieselReceivedLitersLabel: 'मिले लीटर (L)',
    tripDieselRemainingLabel: 'डीजल बाकी बैलेंस',
    drawerDieselHeading: 'डीजल हिसाब और स्टेटस',
    drawerNoDieselDesc: 'इस ट्रिप के लिए अभी तक डीजल एंट्री दर्ज नहीं हुई है।',
  },
};
