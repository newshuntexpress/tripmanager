import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../i18n/LanguageContext';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const { t } = useLanguage();
  const [showGuide, setShowGuide] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleActionClick = async () => {
    if (isInstalled || installing) return;
    setInstalling(true);
    try {
      const result = await install();
      if (result === 'accepted' || result === 'dismissed') {
        return;
      }
    } finally {
      setInstalling(false);
    }
    setShowGuide(true);
  };

  const handleCopyAppLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      // Clipboard unsupported
    }
  };

  const appLaunchUrl = typeof window !== 'undefined' ? window.location.origin : '/';

  const guideModal = showGuide && (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-slate-900 to-emerald-950 text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="My Fleet Manager icon"
              className="w-9 h-9 rounded-xl border border-white/20 shrink-0"
            />
            <div className="min-w-0">
              <h3 className="text-sm font-bold truncate">{t.installMobileAppTitle}</h3>
              <p className="text-[11px] text-emerald-200 truncate">My Fleet Manager</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowGuide(false)}
            aria-label="Close install instructions"
            className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs sm:text-sm text-slate-700">
          {isInIframe && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2.5">
              <p className="font-semibold leading-relaxed">
                Preview frames block automatic installation. Open directly in your browser tab to install onto your home screen or browser:
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={appLaunchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open in Browser
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyAppLink()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-amber-300 rounded-lg hover:bg-amber-100 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedUrl ? t.copiedText : 'Copy App Link'}
                </button>
              </div>
            </div>
          )}

          {isIOS ? (
            <div className="space-y-2">
              <p className="font-semibold text-slate-900">iPhone / iPad (Safari):</p>
              <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600">
                <li className="flex items-center gap-1.5">
                  <span>1. Tap the</span>
                  <Share className="w-3.5 h-3.5 text-sky-600 inline shrink-0" />
                  <strong>Share</strong>
                  <span>button in Safari.</span>
                </li>
                <li>
                  2. Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  3. Tap <strong>Add</strong> — My Fleet Manager launches as a full-screen mobile app.
                </li>
              </ol>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1">
                <p className="font-semibold text-slate-900 text-xs">Android / Desktop Chrome or Edge:</p>
                <p className="text-xs text-slate-600">
                  Tap the browser install icon in the address bar or menu <strong>⋮</strong> and select{' '}
                  <strong>Install app</strong> / <strong>Add to Home screen</strong>.
                </p>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-slate-900 text-xs">iPhone / iPad (Safari):</p>
                <p className="text-xs text-slate-600">
                  Tap <strong>Share</strong> at the bottom of Safari and choose{' '}
                  <strong>Add to Home Screen</strong>.
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowGuide(false)}
            className="w-full py-2.5 text-xs sm:text-sm font-semibold text-white bg-emerald-700 rounded-xl hover:bg-emerald-800 transition-colors cursor-pointer"
          >
            {t.btnCancel === 'Cancel' ? 'Got It' : t.btnCancel}
          </button>
        </div>
      </div>
    </div>
  );

  if (variant === 'header') {
    if (isInstalled) return null;
    if (!isInstallable && !isIOS) return null;

    return (
      <>
        <button
          type="button"
          disabled={installing}
          onClick={() => void handleActionClick()}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold text-slate-900 bg-gradient-to-b from-amber-300 to-amber-400 border border-amber-200 border-b-2 border-b-amber-600 rounded-xl shadow-sm hover:brightness-105 active:translate-y-0.5 transition-all shrink-0 cursor-pointer disabled:opacity-60"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate max-w-[95px] sm:max-w-none">{t.installAppBtn}</span>
        </button>
        {guideModal}
      </>
    );
  }

  return (
    <>
      <section className="bg-white border border-slate-200 border-b-4 border-b-emerald-600 rounded-2xl shadow-[0_12px_28px_-10px_rgba(15,23,42,0.14)] overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-gradient-to-r from-emerald-50/80 via-white to-sky-50/70 border-b border-slate-200 flex items-center gap-2.5">
          <Smartphone className="w-5 h-5 text-emerald-700 shrink-0" />
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              {t.installMobileAppTitle}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5">
              {t.installMobileAppDesc}
            </p>
          </div>
        </div>

        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="My Fleet Manager mobile app icon"
              className="w-12 h-12 rounded-2xl border border-slate-200 shadow-sm shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">My Fleet Manager</p>
              <p className="text-xs text-slate-500">Android APK-Free PWA · iOS Home Screen · Offline Ready</p>
            </div>
          </div>

          {isInstalled ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl shrink-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              {t.mobileAppInstalledBadge}
            </span>
          ) : (
            <button
              type="button"
              disabled={installing}
              onClick={() => void handleActionClick()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-gradient-to-b from-emerald-500 to-emerald-700 border-b-4 border-b-emerald-900 rounded-xl shadow-md hover:brightness-105 active:translate-y-0.5 transition-all cursor-pointer shrink-0 disabled:opacity-60"
            >
              <Download className="w-4 h-4 shrink-0" />
              {t.openInstallGuideBtn}
            </button>
          )}
        </div>
      </section>
      {guideModal}
    </>
  );
};
