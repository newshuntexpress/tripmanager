import React, { useEffect, useRef } from 'react';
import { Megaphone, Settings2 } from 'lucide-react';
import { SiteConfig } from '../types';
import { sanitizeAdSlotId, sanitizeAdsenseClientId } from '../utils/siteConfig';

export type AdPlacementKey = 'top' | 'ledger' | 'public' | 'footer';

interface GoogleAdSlotProps {
  placement: AdPlacementKey;
  label?: string;
  siteConfig: SiteConfig;
  isAdmin?: boolean;
  onConfigureAds?: () => void;
  className?: string;
}

declare global {
  interface Window {
    adsbygoogle?: Record<string, unknown>[];
  }
}

const PLACEMENT_META: Record<
  AdPlacementKey,
  { defaultLabel: string; dimensionsHint: string; heightClass: string }
> = {
  top: {
    defaultLabel: 'Top Workspace Banner',
    dimensionsHint: 'Responsive 728×90 Desktop · 320×100 Mobile',
    heightClass: 'min-h-[72px] sm:min-h-[90px]',
  },
  ledger: {
    defaultLabel: 'Trips & Diesel Ledger Banner',
    dimensionsHint: 'In-Feed Responsive Banner (728×90 / 320×100)',
    heightClass: 'min-h-[72px] sm:min-h-[90px]',
  },
  public: {
    defaultLabel: 'Public Page & Directory Banner',
    dimensionsHint: 'Responsive Leaderboard (728×90 / 320×100)',
    heightClass: 'min-h-[72px] sm:min-h-[90px]',
  },
  footer: {
    defaultLabel: 'Above-Footer Leaderboard',
    dimensionsHint: 'Full-Width Responsive 970×90 / 320×100',
    heightClass: 'min-h-[72px] sm:min-h-[92px]',
  },
};

export const GoogleAdSlot: React.FC<GoogleAdSlotProps> = ({
  placement,
  label,
  siteConfig,
  isAdmin = false,
  onConfigureAds,
  className = '',
}) => {
  const pushedSignatureRef = useRef<string>('');

  const slotEnabled =
    placement === 'top'
      ? siteConfig.adTopEnabled
      : placement === 'ledger'
      ? siteConfig.adLedgerEnabled
      : placement === 'public'
      ? siteConfig.adPublicEnabled
      : siteConfig.adFooterEnabled;

  const rawSlotId =
    placement === 'top'
      ? siteConfig.adSlotTopId
      : placement === 'ledger'
      ? siteConfig.adSlotLedgerId
      : placement === 'public'
      ? siteConfig.adSlotPublicId
      : siteConfig.adSlotFooterId;

  const clientId = sanitizeAdsenseClientId(siteConfig.adsenseClientId);
  const slotId = sanitizeAdSlotId(rawSlotId);
  const hasLiveUnit = Boolean(clientId && slotId);
  const isActivePlacement = Boolean(siteConfig.adsEnabled && slotEnabled);

  useEffect(() => {
    if (!isActivePlacement || !clientId || typeof document === 'undefined') return;

    let accountMeta = document.querySelector<HTMLMetaElement>('meta[name="google-adsense-account"]');
    if (!accountMeta) {
      accountMeta = document.createElement('meta');
      accountMeta.name = 'google-adsense-account';
      document.head.appendChild(accountMeta);
    }
    accountMeta.content = clientId;

    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[data-adsense-client="${clientId}"]`
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        clientId
      )}`;
      script.crossOrigin = 'anonymous';
      script.dataset.adsenseClient = clientId;
      document.head.appendChild(script);
    }
  }, [isActivePlacement, clientId]);

  useEffect(() => {
    if (!isActivePlacement || !hasLiveUnit || typeof window === 'undefined') return;
    const signature = `${placement}:${clientId}:${slotId}`;
    if (pushedSignatureRef.current === signature) return;
    pushedSignatureRef.current = signature;
    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
    } catch {
      // AdSense script blocked by adblocker or still initializing
    }
  }, [isActivePlacement, hasLiveUnit, placement, clientId, slotId]);

  if (!isActivePlacement) {
    return null;
  }

  if (!hasLiveUnit && !siteConfig.adsShowPlaceholders && !isAdmin) {
    return null;
  }

  const meta = PLACEMENT_META[placement];
  const displayTitle = label || meta.defaultLabel;

  if (hasLiveUnit) {
    return (
      <aside
        aria-label={`Advertisement - ${displayTitle}`}
        data-ad-placement={placement}
        className={`w-full max-w-full overflow-hidden rounded-xl border border-slate-200/90 bg-white/90 px-3 py-2 shadow-xs ${className}`}
      >
        <div className="flex items-center justify-between gap-2 mb-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
          <span>Advertisement</span>
          {isAdmin && onConfigureAds && (
            <button
              type="button"
              onClick={onConfigureAds}
              className="inline-flex items-center gap-1 text-[10px] font-semibold normal-case tracking-normal text-slate-500 hover:text-slate-800 whitespace-nowrap cursor-pointer"
            >
              <Settings2 className="w-3 h-3" />
              <span>Edit Ad Unit</span>
            </button>
          )}
        </div>
        <div className={`w-full overflow-hidden flex items-center justify-center ${meta.heightClass}`}>
          <ins
            key={`${clientId}-${slotId}`}
            className="adsbygoogle block w-full"
            style={{ display: 'block', width: '100%' }}
            data-ad-client={clientId}
            data-ad-slot={slotId}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label={`Google Ad Space - ${displayTitle}`}
      data-ad-placement={placement}
      className={`w-full max-w-full overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-100/80 px-3.5 py-2.5 sm:px-4 sm:py-3 ${className}`}
    >
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${meta.heightClass}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 text-slate-600 flex items-center justify-center shrink-0 shadow-2xs">
            <Megaphone className="w-4 h-4 text-sky-700" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Advertisement · Google AdSense Space
            </p>
            <p className="text-xs sm:text-sm font-bold text-slate-800 truncate">
              {displayTitle}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {clientId
                ? `Publisher ${clientId} connected · Add Slot ID to activate this banner`
                : meta.dimensionsHint}
            </p>
          </div>
        </div>

        {isAdmin && onConfigureAds && (
          <button
            type="button"
            onClick={onConfigureAds}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 border-b-2 rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
          >
            <Settings2 className="w-3.5 h-3.5 text-sky-700" />
            <span>Configure Google Ads</span>
          </button>
        )}
      </div>
    </aside>
  );
};
