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
  updatedBy: 'system',
};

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
