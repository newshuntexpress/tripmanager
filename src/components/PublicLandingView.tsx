import React, { useState } from 'react';
import {
  Camera,
  Check,
  FileText,
  Fuel,
  LogIn,
  Share2,
  Truck,
} from 'lucide-react';
import { SiteConfig } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { BiometricAuthCard } from './BiometricAuthCard';
import { GoogleAdSlot } from './GoogleAdSlot';
import type { BiometricPasskeyRecord, BiometricSupportInfo } from '../utils/webauthn';

const HERO_IMAGE_SRC = '/src/assets/images/tripmanager_og_hero_1796922192931.jpg';
const THUMBNAIL_IMAGE_SRC = '/src/assets/images/tripmanager_square_thumb_1796923481528.jpg';
const CANONICAL_SHARE_URL = 'https://tripmanager.online/';

interface PublicLandingViewProps {
  siteConfig: SiteConfig;
  authLoading: boolean;
  authError: string;
  biometricSupport: BiometricSupportInfo;
  enrolledPasskeys: BiometricPasskeyRecord[];
  biometricBusy: boolean;
  biometricError: string;
  onSignInGoogle: () => void;
  onStartGuestSession: () => void;
  onOpenShareModal?: () => void;
  onBiometricAuthenticate: (credentialIds?: string[]) => Promise<void>;
  onBiometricSetupFromLogin: (driverName: string) => Promise<void>;
  onRemoveBiometricPasskey: (credentialId: string) => Promise<void>;
}

export const PublicLandingView: React.FC<PublicLandingViewProps> = ({
  siteConfig,
  authLoading,
  authError,
  biometricSupport,
  enrolledPasskeys,
  biometricBusy,
  biometricError,
  onSignInGoogle,
  onStartGuestSession,
  onOpenShareModal,
  onBiometricAuthenticate,
  onBiometricSetupFromLogin,
  onRemoveBiometricPasskey,
}) => {
  const { t } = useLanguage();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [thumbImgFailed, setThumbImgFailed] = useState(false);
  const [shareState, setShareState] = useState<'idle' | 'copied'>('idle');

  const domainLabel = (siteConfig.footerDomainLabel || 'tripmanager.online').trim();
  const brandTitle = (siteConfig.appBrand || t.appBrand).trim();
  const brandSubtitle = (siteConfig.appSubtitle || t.appSubtitle).trim();

  const handleShareWebsite = async () => {
    if (onOpenShareModal) {
      onOpenShareModal();
      return;
    }
    const shareTitle = `${domainLabel} — ${brandTitle}`;
    const shareText = `${brandSubtitle}. ${t.privateCloudDesc}`;
    const shareUrl =
      typeof window !== 'undefined' && window.location.hostname.includes('tripmanager.online')
        ? window.location.origin
        : CANONICAL_SHARE_URL;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') {
          return;
        }
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setShareState('copied');
        window.setTimeout(() => setShareState('idle'), 2600);
      } catch {
        // Ignore clipboard denial in restricted iframe contexts
      }
    }
  };

  const capabilities = [
    {
      num: '01.',
      icon: Camera,
      title: 'CamScanner A4 Bills',
      desc: 'Capture delivery notes, clean shadows cleanly, attach a second page, and keep cloud copies ready.',
    },
    {
      num: '02.',
      icon: Truck,
      title: 'Local & GCC Routes',
      desc: 'Log domestic Riyadh–Jeddah–Dammam hauls alongside international GCC cross-border dispatches.',
    },
    {
      num: '03.',
      icon: Fuel,
      title: 'Trip + Diesel Ledger',
      desc: 'Reconcile trip freight payments, diesel fills, pump receipts, and pending SAR balances in one view.',
    },
    {
      num: '04.',
      icon: FileText,
      title: 'A4 PDF & JPEG Export',
      desc: 'Track Mokhalpha fines with trips and generate clean statement sheets ready for WhatsApp.',
    },
  ];

  return (
    <main className="flex-1 w-full px-3 sm:px-6 py-5 sm:py-8 lg:py-10">
      <div className="max-w-6xl w-full mx-auto space-y-5 sm:space-y-6">
        {/* Balanced Hero Showcase + Driver Sign-In Workspace */}
        <section className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-5 lg:gap-6">
          {/* Left: High-Impact Saudi Freight Showcase */}
          <div className="lg:col-span-7 relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-200/80 shadow-sm min-h-[340px] sm:min-h-[420px] lg:min-h-full flex flex-col justify-between">
            {!heroImgFailed ? (
              <img
                src={HERO_IMAGE_SRC}
                alt="White and emerald heavy commercial freight trucks on a Saudi highway with Riyadh skyline at golden hour"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 flex items-center justify-center">
                <Truck className="w-16 h-16 text-emerald-400/80" />
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/55 to-slate-950/25" />

            {/* Top bar inside Hero: domain label + direct share trigger */}
            <div className="relative z-10 p-4 sm:p-6 flex items-center justify-between gap-3">
              <p className="text-xs font-mono tracking-wide text-emerald-300 truncate">
                {domainLabel} · {t.ksaTransportTag}
              </p>
              <button
                type="button"
                onClick={handleShareWebsite}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/70 hover:bg-slate-900 text-white border border-white/20 text-xs font-medium backdrop-blur-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {shareState === 'copied' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Link copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5 text-emerald-300" />
                    <span>{t.share} {domainLabel}</span>
                  </>
                )}
              </button>
            </div>

            {/* Bottom Editorial Hero Content */}
            <div className="relative z-10 p-5 sm:p-7 space-y-4">
              <div className="space-y-2">
                <h1 className="text-[clamp(1.75rem,2.8vw,2.45rem)] font-bold text-white tracking-tight leading-[1.12] text-balance font-display">
                  {brandTitle}
                </h1>
                <p className="text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed">
                  {brandSubtitle}. {t.privateCloudDesc}
                </p>
              </div>

              <div className="pt-3 border-t border-white/15 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-200/90 font-medium">
                <span>Local (KSA) &amp; GCC Corridors</span>
                <span className="text-emerald-400">·</span>
                <span>SAR Freight &amp; Diesel Balance</span>
                <span className="text-emerald-400">·</span>
                <span>English · العربية · اردو · हिन्दी</span>
              </div>
            </div>
          </div>

          {/* Right: Driver Sign-In & Biometric Access Card */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 flex flex-col justify-center space-y-4 shadow-sm">
            <div className="space-y-2">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-xl overflow-hidden border border-emerald-200 bg-slate-900 shrink-0 shadow-sm flex items-center justify-center">
                  {!thumbImgFailed ? (
                    <img
                      src={THUMBNAIL_IMAGE_SRC}
                      alt={`${domainLabel} fleet thumbnail`}
                      referrerPolicy="no-referrer"
                      onError={() => setThumbImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Truck className="w-5 h-5 text-emerald-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-snug font-display text-balance">
                    {t.signInHeading}
                  </h2>
                </div>
              </div>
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
                  onAuthenticate={onBiometricAuthenticate}
                  onSetupPasskey={onBiometricSetupFromLogin}
                  onRemovePasskey={onRemoveBiometricPasskey}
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
                onClick={onSignInGoogle}
                className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>{authLoading ? t.openingGoogle : t.continueGoogle}</span>
              </button>

              {siteConfig.enableGuestMode && (
                <button
                  type="button"
                  onClick={onStartGuestSession}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  {t.startGuest}
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Core Fleet & Ledger Capabilities (01 - 04) */}
        <section
          aria-label="Core platform capabilities"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4"
        >
          {capabilities.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.num}
                className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-2 hover:border-emerald-300 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-semibold text-emerald-700">
                    {item.num}
                  </span>
                  <Icon className="w-4 h-4 text-slate-500 shrink-0" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 font-display">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </section>

        <GoogleAdSlot
          placement="public"
          label="Google AdSense · Welcome & Directory Space"
          siteConfig={siteConfig}
        />
      </div>
    </main>
  );
};
