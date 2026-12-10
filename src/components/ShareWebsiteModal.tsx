import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Loader2, Share2, Truck, X } from 'lucide-react';
import { SiteConfig } from '../types';
import { useLanguage } from '../i18n/LanguageContext';

const HERO_PREVIEW_SRC = '/src/assets/images/tripmanager_og_hero_1796922192931.jpg';
const SQUARE_THUMB_SRC = '/src/assets/images/tripmanager_square_thumb_1796923481528.jpg';

interface ShareWebsiteModalProps {
  open: boolean;
  siteConfig: SiteConfig;
  onClose: () => void;
}

export const ShareWebsiteModal: React.FC<ShareWebsiteModalProps> = ({
  open,
  siteConfig,
  onClose,
}) => {
  const { t } = useLanguage();
  const [heroFailed, setHeroFailed] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);
  const [sharingWithImage, setSharingWithImage] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState('');

  if (!open) return null;

  const domainLabel = (siteConfig.footerDomainLabel || 'tripmanager.online').trim();
  const brandTitle = (siteConfig.appBrand || t.appBrand).trim();
  const brandSubtitle = (
    siteConfig.appSubtitle || 'Saudi Fleet, Trip & Diesel Ledger'
  ).trim();

  const resolvedUrl = (() => {
    if (typeof window === 'undefined') return 'https://tripmanager.online/';
    const host = window.location.hostname.toLowerCase();
    if (!host || host === 'localhost' || host === '127.0.0.1') {
      return 'https://tripmanager.online/';
    }
    return `${window.location.origin}/`;
  })();

  const shareTitle = `${domainLabel} — ${brandTitle}`;
  const shareDescription = `${brandSubtitle}. Scan delivery notes, track Local & GCC trips, and reconcile Diesel balances.`;
  const fullShareMessage = `${shareTitle}\n${shareDescription}\n${resolvedUrl}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(fullShareMessage)}`;

  const handleNativeShareWithThumbnail = async () => {
    setSharingWithImage(true);
    setShareNote('');
    try {
      let imageFile: File | null = null;
      try {
        const resp = await fetch('/og-preview.jpg');
        if (resp.ok) {
          const blob = await resp.blob();
          imageFile = new File([blob], 'tripmanager-preview.jpg', {
            type: 'image/jpeg',
          });
        }
      } catch {
        // Fallback to URL-only share if image fetch fails
      }

      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        if (
          imageFile &&
          typeof navigator.canShare === 'function' &&
          navigator.canShare({ files: [imageFile] })
        ) {
          await navigator.share({
            title: shareTitle,
            text: `${shareDescription}\n${resolvedUrl}`,
            files: [imageFile],
          });
          setShareNote('Shared with website preview photo.');
          return;
        }

        await navigator.share({
          title: shareTitle,
          text: shareDescription,
          url: resolvedUrl,
        });
        setShareNote('Share sheet opened.');
        return;
      }

      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullShareMessage);
        setCopied(true);
        setShareNote('Link and description copied to clipboard.');
        window.setTimeout(() => setCopied(false), 2600);
      }
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          try {
            await navigator.clipboard.writeText(fullShareMessage);
            setCopied(true);
            setShareNote('Link and description copied to clipboard.');
            window.setTimeout(() => setCopied(false), 2600);
          } catch {
            // Ignore clipboard errors in restricted frames
          }
        }
      }
    } finally {
      setSharingWithImage(false);
    }
  };

  const handleCopyLink = async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(fullShareMessage);
      setCopied(true);
      setShareNote('Website link & preview text copied.');
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      // Ignore clipboard denial
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Share ${domainLabel}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Share2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <h2 className="text-sm sm:text-base font-bold text-slate-900 font-display truncate">
              {t.share} {domainLabel}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Rich Share Card Preview (shows exactly what recipients see) */}
          <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
            <div className="relative aspect-[1200/630] bg-slate-900 overflow-hidden">
              {!heroFailed ? (
                <img
                  src={HERO_PREVIEW_SRC}
                  alt="tripmanager.online social share banner preview"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-900 to-emerald-950 flex items-center justify-center">
                  <Truck className="w-10 h-10 text-emerald-400" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
              <div className="absolute bottom-2.5 start-3 end-3 flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg overflow-hidden border border-white/40 bg-slate-900 shrink-0 shadow">
                  {!thumbFailed ? (
                    <img
                      src={SQUARE_THUMB_SRC}
                      alt="Square share thumbnail"
                      referrerPolicy="no-referrer"
                      onError={() => setThumbFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Truck className="w-4 h-4 text-emerald-400" />
                    </div>
                  )}
                </div>
                <span className="text-xs font-mono font-semibold text-white truncate drop-shadow">
                  {domainLabel}
                </span>
              </div>
            </div>

            <div className="p-3 bg-white space-y-1 border-t border-slate-200">
              <p className="text-xs font-mono text-emerald-700 truncate">{resolvedUrl}</p>
              <p className="text-sm font-bold text-slate-900 leading-snug">{shareTitle}</p>
              <p className="text-xs text-slate-600 line-clamp-2">{shareDescription}</p>
            </div>
          </div>

          {shareNote && (
            <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              {shareNote}
            </p>
          )}

          {/* Share Actions */}
          <div className="space-y-2">
            <button
              type="button"
              disabled={sharingWithImage}
              onClick={handleNativeShareWithThumbnail}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold disabled:opacity-60 transition-colors cursor-pointer"
            >
              {sharingWithImage ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Share2 className="w-4 h-4 shrink-0" />
              )}
              <span>Share with Preview Photo</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span>WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>{t.copiedText}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.copyText}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
