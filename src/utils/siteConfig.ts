import {
  ADMIN_BOOTSTRAP_EMAIL,
  InfoPageKey,
  SiteConfig,
  SitePageContent,
  VALIDATION_BOUNDS,
} from '../types';

export const ALL_INFO_PAGE_KEYS: InfoPageKey[] = [
  'about',
  'contact',
  'privacy',
  'disclaimer',
  'terms',
  'sitemap',
];

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  id: 'global',
  appBrand: 'My Fleet Manager',
  appSubtitle: 'Saudi Arabia Transport & Payment Ledger',
  supportEmail: 'support@tripmanager.online',
  footerCopyrightPrefix: 'Copyright © 2026 all rights reserved :',
  footerDomainLabel: 'tripmanager.online',
  announcementEnabled: false,
  announcementText: '',
  announcementTone: 'info',
  maintenanceMode: false,
  maintenanceMessage:
    'Scheduled maintenance is currently in progress. Please check back shortly.',
  enableGuestMode: true,
  enableTripsModule: true,
  enableDieselModule: true,
  enableMokhalphaModule: true,
  enableReportsModule: true,
  enableBiometricLogin: true,
  enablePwaInstall: true,
  showFooter: true,
  hiddenFooterPages: [],
  adsEnabled: true,
  adsShowPlaceholders: true,
  adsenseClientId: '',
  adTopEnabled: true,
  adSlotTopId: '',
  adLedgerEnabled: true,
  adSlotLedgerId: '',
  adPublicEnabled: true,
  adSlotPublicId: '',
  adFooterEnabled: true,
  adSlotFooterId: '',
  updatedBy: 'system',
};

export function sanitizeAdsenseClientId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, VALIDATION_BOUNDS.adsenseClientIdMaxLength);
  return VALIDATION_BOUNDS.adsenseClientIdPattern.test(trimmed) ? trimmed : '';
}

export function sanitizeAdSlotId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, VALIDATION_BOUNDS.adSlotIdMaxLength);
  return VALIDATION_BOUNDS.adSlotIdPattern.test(trimmed) ? trimmed : '';
}

export function isVerifiedBootstrappedEmail(email: string | null | undefined, emailVerified?: boolean): boolean {
  return (
    Boolean(emailVerified) &&
    typeof email === 'string' &&
    email.trim().toLowerCase() === ADMIN_BOOTSTRAP_EMAIL
  );
}

export function normalizeSiteConfig(raw: Partial<SiteConfig> | null | undefined): SiteConfig {
  const src = raw ?? {};
  const hiddenPages = Array.isArray(src.hiddenFooterPages)
    ? src.hiddenFooterPages.filter((key): key is InfoPageKey =>
        ALL_INFO_PAGE_KEYS.includes(key as InfoPageKey)
      )
    : [];

  return {
    id: 'global',
    appBrand:
      (typeof src.appBrand === 'string' && src.appBrand.trim())
        ? src.appBrand.trim().slice(0, VALIDATION_BOUNDS.appBrandMaxLength)
        : DEFAULT_SITE_CONFIG.appBrand,
    appSubtitle:
      typeof src.appSubtitle === 'string'
        ? src.appSubtitle.slice(0, VALIDATION_BOUNDS.appSubtitleMaxLength)
        : DEFAULT_SITE_CONFIG.appSubtitle,
    supportEmail:
      typeof src.supportEmail === 'string' && src.supportEmail.trim()
        ? src.supportEmail.trim().slice(0, VALIDATION_BOUNDS.supportEmailMaxLength)
        : DEFAULT_SITE_CONFIG.supportEmail,
    footerCopyrightPrefix:
      typeof src.footerCopyrightPrefix === 'string'
        ? src.footerCopyrightPrefix.slice(0, VALIDATION_BOUNDS.footerCopyrightPrefixMaxLength)
        : DEFAULT_SITE_CONFIG.footerCopyrightPrefix,
    footerDomainLabel:
      typeof src.footerDomainLabel === 'string' && src.footerDomainLabel.trim()
        ? src.footerDomainLabel.trim().slice(0, VALIDATION_BOUNDS.footerDomainLabelMaxLength)
        : DEFAULT_SITE_CONFIG.footerDomainLabel,
    announcementEnabled: Boolean(src.announcementEnabled),
    announcementText:
      typeof src.announcementText === 'string'
        ? src.announcementText.slice(0, VALIDATION_BOUNDS.announcementTextMaxLength)
        : '',
    announcementTone:
      src.announcementTone === 'warning' || src.announcementTone === 'alert'
        ? src.announcementTone
        : 'info',
    maintenanceMode: Boolean(src.maintenanceMode),
    maintenanceMessage:
      typeof src.maintenanceMessage === 'string' && src.maintenanceMessage.trim()
        ? src.maintenanceMessage.slice(0, VALIDATION_BOUNDS.maintenanceMessageMaxLength)
        : DEFAULT_SITE_CONFIG.maintenanceMessage,
    enableGuestMode: src.enableGuestMode ?? true,
    enableTripsModule: src.enableTripsModule ?? true,
    enableDieselModule: src.enableDieselModule ?? true,
    enableMokhalphaModule: src.enableMokhalphaModule ?? true,
    enableReportsModule: src.enableReportsModule ?? true,
    enableBiometricLogin: src.enableBiometricLogin ?? true,
    enablePwaInstall: src.enablePwaInstall ?? true,
    showFooter: src.showFooter ?? true,
    hiddenFooterPages: Array.from(new Set(hiddenPages)).slice(0, 6),
    adsEnabled: src.adsEnabled ?? true,
    adsShowPlaceholders: src.adsShowPlaceholders ?? true,
    adsenseClientId: sanitizeAdsenseClientId(src.adsenseClientId),
    adTopEnabled: src.adTopEnabled ?? true,
    adSlotTopId: sanitizeAdSlotId(src.adSlotTopId),
    adLedgerEnabled: src.adLedgerEnabled ?? true,
    adSlotLedgerId: sanitizeAdSlotId(src.adSlotLedgerId),
    adPublicEnabled: src.adPublicEnabled ?? true,
    adSlotPublicId: sanitizeAdSlotId(src.adSlotPublicId),
    adFooterEnabled: src.adFooterEnabled ?? true,
    adSlotFooterId: sanitizeAdSlotId(src.adSlotFooterId),
    updatedBy:
      typeof src.updatedBy === 'string' && src.updatedBy.trim()
        ? src.updatedBy.trim().slice(0, VALIDATION_BOUNDS.idMaxLength)
        : 'system',
  };
}

export function sanitizeSitePagePayload(
  pageId: InfoPageKey,
  draft: Partial<SitePageContent>,
  adminUid: string
): SitePageContent {
  return {
    id: pageId,
    title:
      (draft.title || pageId.toUpperCase())
        .trim()
        .slice(0, VALIDATION_BOUNDS.pageTitleMaxLength) || pageId.toUpperCase(),
    subtitle: (draft.subtitle || '').trim().slice(0, VALIDATION_BOUNDS.pageSubtitleMaxLength),
    badgeText: (draft.badgeText || '').trim().slice(0, VALIDATION_BOUNDS.pageBadgeMaxLength),
    bodyText: (draft.bodyText || '').slice(0, VALIDATION_BOUNDS.pageBodyMaxLength),
    isHidden: Boolean(draft.isHidden),
    updatedBy: adminUid.slice(0, VALIDATION_BOUNDS.idMaxLength) || 'admin',
  };
}

export const DEFAULT_INFO_PAGE_TEMPLATES: Record<
  InfoPageKey,
  { title: string; subtitle: string; badgeText: string; bodyText: string }
> = {
  about: {
    title: 'About Us',
    subtitle:
      'Built for Saudi fleet drivers and transport operators to manage trips, delivery notes, diesel accounts, and payment collections in one reliable place.',
    badgeText: 'My Fleet Manager · Saudi Arabia Freight & Transport Logistics',
    bodyText: [
      '## Built for Everyday Fleet Drivers & Coordinators',
      'tripmanager.online (My Fleet Manager) is designed for heavy truck drivers, owner-operators, and transport dispatchers working across Saudi Arabian freight corridors—from Riyadh, Jeddah, and Dammam to Jubail, Yanbu, NEOM, and King Abdullah Port.',
      '## Trips & Delivery Handover',
      'Log loading and unloading dates, scan A4 delivery notes, track Transport Dept. handovers, and reconcile paid versus pending SAR balances.',
      '## Diesel Account Ledger & Mokhalpha Log',
      'Track approved fuel totals, diesel amounts and liters received so far, remaining balances due, and trip-linked mokhalpha traffic or transport violations in one place.',
      '## A4 Statements & Cloud Sync',
      'Generate A4 JPEG and PDF statements ready for WhatsApp or department review, protected by private Google Cloud sync and FaceID/Fingerprint passkeys.',
    ].join('\n\n'),
  },
  contact: {
    title: 'Contact Us',
    subtitle:
      'Reach the My Fleet Manager team for driver account help, trip ledger support, or privacy inquiries.',
    badgeText: 'Saturday – Thursday · 08:00 AM – 08:00 PM (AST)',
    bodyText: [
      '## Direct Driver & Fleet Support',
      'Available for Saudi fleet drivers, dispatch coordinators, and transport company inquiries across Local and International corridors.',
    ].join('\n\n'),
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle:
      'How tripmanager.online handles your driver profile, trip records, diesel logs, biometric passkeys, and scanned documents.',
    badgeText: 'Effective Date: January 1, 2026 · My Fleet Manager',
    bodyText: [
      '## 01. Information Stored in Your Account',
      'When you use tripmanager.online (My Fleet Manager), we only store the operational records you actively enter: driver profile details (name, truck plate, transport company, and phone), trip loading and unloading dates, delivery note numbers and handover status, mokhalpha violation logs, Diesel Ledger fuel balances, and optional delivery note scan images or PDFs.',
      '## 02. Authentication & Biometric Passkeys (WebAuthn)',
      'Cloud-synced accounts use Google Sign-In via Firebase Authentication. If you enable FaceID or Fingerprint access, your device creates a cryptographic WebAuthn passkey. Raw biometric data (facial scans or fingerprints) never leaves your device and is never transmitted to or stored on tripmanager.online servers.',
      '## 03. Document Scanning & Automated Field Extraction',
      'When you capture or upload a delivery note and choose automated field extraction, the selected image is processed solely to read trip dates, route names, delivery numbers, and amounts into your ledger form. Your documents are never sold, rented, or used for third-party advertising.',
      '## 04. Data Isolation & Guest Mode',
      'Each authenticated driver account is isolated under its own verified user identifier in Cloud Firestore so other drivers cannot read or modify your trips, scans, or diesel records. If you choose Guest Session mode, your entries remain local to your active browser session without uploading to cloud storage.',
      '## 05. Exports, Retention & Deletion Rights',
      'You can export your trip statements and diesel ledgers as A4 JPEG or PDF files at any time, and you may edit or permanently delete individual trips, attachments, diesel entries, or enrolled biometric passkeys directly inside the application.',
    ].join('\n\n'),
  },
  disclaimer: {
    title: 'Disclaimer',
    subtitle:
      'Important clarification on operational estimates, document scan auto-fill, and official settlement verification.',
    badgeText: 'Updated: 2026 · Operational Record-Keeping Notice',
    bodyText: [
      '## 01. Record-Keeping Aid Only',
      'All trip ledgers, diesel accounting totals, violation logs, and financial summaries generated inside tripmanager.online (My Fleet Manager) are provided strictly as personal and fleet record-keeping tools. They do not constitute audited accounting, tax advice, or binding legal invoices.',
      '## 02. Document Scan & OCR Accuracy',
      'Automated text extraction from scanned delivery notes or fuel receipts can be affected by paper wear, handwriting, lighting, or camera angle. Users must review and verify all dates, delivery numbers, route names, and SAR amounts before saving entries or submitting statements to any Transport Department.',
      '## 03. No Affiliation with Government Agencies',
      'tripmanager.online is an independent fleet management tool and is not affiliated with, endorsed by, or an official portal of any Saudi government authority, traffic department, or fuel station network. Always verify official mokhalpha fines and compliance notices through authorized government channels.',
    ].join('\n\n'),
  },
  terms: {
    title: 'Terms & Conditions',
    subtitle:
      'Standard terms governing your use of tripmanager.online (My Fleet Manager) ledgers, exports, and cloud backup tools.',
    badgeText: 'Effective Date: January 1, 2026 · Terms of Use',
    bodyText: [
      '## 01. Acceptance of Terms',
      'By accessing or using tripmanager.online (My Fleet Manager), you agree to follow these Terms & Conditions and all applicable local laws. If you do not agree with any part of these terms, please discontinue use of the service.',
      '## 02. Account & Passkey Security',
      'You are responsible for maintaining the security of the Google account and any device-level FaceID or Fingerprint passkeys linked to your fleet workspace. Keep your signed-in devices protected and remove lost device passkeys from Settings if a device is replaced.',
      '## 03. User-Entered Content & Acceptable Use',
      'You retain ownership of the trip logs, diesel records, driver profile information, and document scans you upload. You agree not to upload unlawful content, attempt to access another driver private records, or disrupt the availability of tripmanager.online.',
      '## 04. Service Availability & Personal Backups',
      'While cloud-synced accounts store records in Cloud Firestore, we recommend exporting periodic A4 JPEG or PDF statements for your own permanent archives. Guest sessions run locally in your browser session and are not backed up to cloud storage.',
      '## 05. Intellectual Property & Limitation of Liability',
      'The My Fleet Manager interface, report templates, and software running on tripmanager.online are protected by copyright and provided on an as-is and as-available basis without liability for indirect losses or inaccurately entered data.',
    ].join('\n\n'),
  },
  sitemap: {
    title: 'Sitemap',
    subtitle:
      'Complete navigation map of all workspace ledgers, reporting tools, and information pages on tripmanager.online.',
    badgeText: 'Complete Workspace & Public Directory',
    bodyText: '',
  },
};

export function getEffectivePageDraft(
  pageId: InfoPageKey,
  override: SitePageContent | undefined,
  isHiddenInFooter: boolean,
  adminUid = 'admin'
): SitePageContent {
  const tpl = DEFAULT_INFO_PAGE_TEMPLATES[pageId];
  if (override) {
    return {
      id: pageId,
      title: override.title?.trim() || tpl.title,
      subtitle: override.subtitle?.trim() || tpl.subtitle,
      badgeText: override.badgeText?.trim() || tpl.badgeText,
      bodyText: override.bodyText?.trim() ? override.bodyText : tpl.bodyText,
      isHidden: override.isHidden ?? isHiddenInFooter,
      updatedBy: override.updatedBy || adminUid,
    };
  }
  return {
    id: pageId,
    title: tpl.title,
    subtitle: tpl.subtitle,
    badgeText: tpl.badgeText,
    bodyText: tpl.bodyText,
    isHidden: isHiddenInFooter,
    updatedBy: adminUid,
  };
}

