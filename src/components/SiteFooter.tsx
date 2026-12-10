import React, { useEffect, useState } from 'react';
import { Eye, Loader2, Pencil, Save, Share2, Users, X } from 'lucide-react';
import { ActiveView, SiteConfig, VALIDATION_BOUNDS } from '../types';
import { useLanguage } from '../i18n/LanguageContext';

import type { InfoPageKind } from './InfoPagesView';

interface SiteFooterProps {
  currentPage?: ActiveView | null;
  siteConfig?: SiteConfig;
  isAdmin?: boolean;
  visitorCount?: number | null;
  onlineUsersCount?: number;
  onOpenAdminPanel?: () => void;
  onSaveFooterConfig?: (
    updates: Partial<Pick<SiteConfig, 'footerCopyrightPrefix' | 'footerDomainLabel' | 'hiddenFooterPages'>>
  ) => Promise<void>;
  onNavigate: (page: InfoPageKind) => void;
  onGoHome?: () => void;
  onShareWebsite?: () => void;
  className?: string;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({
  currentPage,
  siteConfig,
  isAdmin = false,
  visitorCount = null,
  onlineUsersCount,
  onOpenAdminPanel,
  onSaveFooterConfig,
  onNavigate,
  onGoHome,
  onShareWebsite,
  className = '',
}) => {
  const { t } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [prefixDraft, setPrefixDraft] = useState(
    siteConfig?.footerCopyrightPrefix ?? 'Copyright © 2026 all rights reserved :'
  );
  const [domainDraft, setDomainDraft] = useState(
    siteConfig?.footerDomainLabel || 'tripmanager.online'
  );
  const [hiddenDraft, setHiddenDraft] = useState<InfoPageKind[]>(
    siteConfig?.hiddenFooterPages ?? []
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editing && siteConfig) {
      setPrefixDraft(siteConfig.footerCopyrightPrefix);
      setDomainDraft(siteConfig.footerDomainLabel);
      setHiddenDraft(siteConfig.hiddenFooterPages);
    }
  }, [siteConfig, editing]);

  if (siteConfig && !siteConfig.showFooter && !isAdmin) {
    return null;
  }

  const hiddenSet = new Set(siteConfig?.hiddenFooterPages ?? []);

  const baseLinks: { id: InfoPageKind; label: string }[] = [
    { id: 'about', label: t.navAboutUs },
    { id: 'contact', label: t.navContactUs },
    { id: 'privacy', label: t.navPrivacyPolicy },
    { id: 'disclaimer', label: t.navDisclaimer },
    { id: 'terms', label: t.navTerms },
    { id: 'sitemap', label: t.navSitemap },
  ];
  const links = baseLinks.filter((item) => !hiddenSet.has(item.id));

  const copyrightPrefix =
    siteConfig?.footerCopyrightPrefix ?? 'Copyright © 2026 all rights reserved :';
  const domainLabel = siteConfig?.footerDomainLabel || 'tripmanager.online';

  const handleToggleHidden = (id: InfoPageKind) => {
    setHiddenDraft((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveFooterConfig) return;
    setSaving(true);
    try {
      await onSaveFooterConfig({
        footerCopyrightPrefix: prefixDraft.slice(0, VALIDATION_BOUNDS.footerCopyrightPrefixMaxLength),
        footerDomainLabel:
          domainDraft.trim().slice(0, VALIDATION_BOUNDS.footerDomainLabelMaxLength) ||
          'tripmanager.online',
        hiddenFooterPages: hiddenDraft,
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <footer
      className={`w-full overflow-x-hidden border-t border-gray-300 bg-gradient-to-b from-gray-100 via-gray-100 to-gray-200/95 text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_-4px_14px_-6px_rgba(15,23,42,0.12)] ${className}`}
    >
      {isAdmin && editing && onSaveFooterConfig && (
        <form
          onSubmit={handleSave}
          className="w-full px-2.5 sm:px-4 lg:px-6 py-2.5 bg-amber-50/95 border-b border-amber-300 space-y-2 text-[11px]"
        >
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 font-semibold text-slate-700">
              <span>Copyright:</span>
              <input
                type="text"
                maxLength={VALIDATION_BOUNDS.footerCopyrightPrefixMaxLength}
                value={prefixDraft}
                onChange={(e) => setPrefixDraft(e.target.value)}
                className="px-2 py-1 text-xs bg-white border border-slate-300 rounded-md w-52 sm:w-64"
              />
            </label>
            <label className="flex items-center gap-1.5 font-semibold text-slate-700">
              <span>Domain Link:</span>
              <input
                type="text"
                required
                maxLength={VALIDATION_BOUNDS.footerDomainLabelMaxLength}
                value={domainDraft}
                onChange={(e) => setDomainDraft(e.target.value)}
                className="px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded-md w-36 sm:w-44"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2 ms-auto">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span>Cancel</span>
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md disabled:opacity-60 cursor-pointer"
              >
                {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                <span>Save Footer</span>
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-700">
            <span className="font-semibold">Show links:</span>
            {baseLinks.map((item) => {
              const visible = !hiddenDraft.includes(item.id);
              return (
                <label key={item.id} className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={visible}
                    onChange={() => handleToggleHidden(item.id)}
                    className="w-3.5 h-3.5 accent-emerald-700 cursor-pointer"
                  />
                  <span>{item.label}</span>
                </label>
              );
            })}
          </div>
        </form>
      )}

      <div className="w-full px-2.5 sm:px-4 lg:px-6 py-2 flex flex-col md:flex-row items-center justify-between gap-2 text-[10px] sm:text-[11px]">
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 max-w-full">
          <p className="font-semibold text-slate-700 text-center md:text-start px-2.5 py-1 rounded-lg bg-gradient-to-b from-white to-gray-100 border border-gray-300 border-b-2 border-b-gray-300 shadow-[inset_0_1px_0_rgba(255,255,255,1),0_1px_4px_-1px_rgba(15,23,42,0.08)] max-w-full leading-tight">
            {copyrightPrefix}
            <a
              href="/"
              onClick={(e) => {
                if (onGoHome) {
                  e.preventDefault();
                  onGoHome();
                }
              }}
              className="text-emerald-700 hover:text-red-600 hover:underline underline-offset-2 font-bold transition-colors"
            >
              {domainLabel}
            </a>
          </p>
          {typeof visitorCount === 'number' && (
            <span
              title="Total Website Visitors (Admins excluded)"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gradient-to-b from-white to-gray-100 border border-gray-300 border-b-2 border-b-gray-300 shadow-[inset_0_1px_0_rgba(255,255,255,1),0_1px_4px_-1px_rgba(15,23,42,0.08)] font-semibold text-slate-700 tabular-nums whitespace-nowrap"
            >
              <Eye className="w-3 h-3 text-sky-700 shrink-0" />
              <span>Visitors: {new Intl.NumberFormat('en-US').format(visitorCount)}</span>
            </span>
          )}
          {isAdmin && typeof onlineUsersCount === 'number' && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              title="Live users currently using the app (Visible to Admin only)"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-300 border-b-2 border-b-emerald-500 text-emerald-900 font-bold tabular-nums whitespace-nowrap hover:bg-emerald-100 cursor-pointer shrink-0"
            >
              <Users className="w-3 h-3 text-emerald-700 shrink-0" />
              <span>Online: {onlineUsersCount}</span>
            </button>
          )}
          {onShareWebsite && (
            <button
              type="button"
              onClick={onShareWebsite}
              title={`Share ${domainLabel}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap transition-all cursor-pointer border border-b-2 bg-gradient-to-b from-white via-gray-50 to-gray-200 text-slate-700 border-gray-300 border-b-gray-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_2px_4px_-1px_rgba(15,23,42,0.1)] hover:bg-gradient-to-b hover:from-red-500 hover:via-red-600 hover:to-red-700 hover:text-white hover:border-red-700 hover:border-b-red-900 hover:-translate-y-0.5 active:translate-y-0.5 shrink-0"
            >
              <Share2 className="w-3 h-3 shrink-0" />
              <span>{t.share}</span>
            </button>
          )}
          {isAdmin && onSaveFooterConfig && (
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              title="Edit Footer & Links"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg font-bold text-slate-800 bg-amber-100 border border-amber-300 border-b-2 border-b-amber-500 hover:bg-amber-200 cursor-pointer shrink-0"
            >
              <Pencil className="w-3 h-3" />
              <span>{editing ? 'Close' : 'Edit Footer'}</span>
            </button>
          )}
        </div>

        {links.length > 0 && (
          <nav
            aria-label="Footer navigation"
            className="grid grid-cols-3 sm:flex sm:flex-wrap items-center justify-center md:justify-end gap-1.5 w-full md:w-auto"
          >
            {links.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`w-full sm:w-auto px-2 sm:px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap truncate text-center transition-all cursor-pointer border border-b-2 hover:bg-gradient-to-b hover:from-red-500 hover:via-red-600 hover:to-red-700 hover:text-white hover:border-red-700 hover:border-b-red-900 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_3px_8px_-1px_rgba(220,38,38,0.45)] hover:-translate-y-0.5 active:translate-y-0.5 ${
                    isActive
                      ? 'bg-gradient-to-b from-emerald-500 via-emerald-600 to-emerald-700 text-white border-emerald-600 border-b-emerald-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_2px_6px_-1px_rgba(16,185,129,0.35)]'
                      : 'bg-gradient-to-b from-white via-gray-50 to-gray-200 text-slate-700 border-gray-300 border-b-gray-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_2px_4px_-1px_rgba(15,23,42,0.1)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </footer>
  );
};

