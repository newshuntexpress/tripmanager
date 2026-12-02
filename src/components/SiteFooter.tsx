import React from 'react';
import { ActiveView, SiteConfig } from '../types';
import { useLanguage } from '../i18n/LanguageContext';

import type { InfoPageKind } from './InfoPagesView';

interface SiteFooterProps {
  currentPage?: ActiveView | null;
  siteConfig?: SiteConfig;
  onNavigate: (page: InfoPageKind) => void;
  onGoHome?: () => void;
  className?: string;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({
  currentPage,
  siteConfig,
  onNavigate,
  onGoHome,
  className = '',
}) => {
  const { t } = useLanguage();

  if (siteConfig && !siteConfig.showFooter) {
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

  return (
    <footer
      className={`w-full overflow-x-hidden border-t border-gray-300 bg-gradient-to-b from-gray-100 via-gray-100 to-gray-200/95 text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_-4px_14px_-6px_rgba(15,23,42,0.12)] ${className}`}
    >
      <div className="w-full px-2.5 sm:px-4 lg:px-6 py-2 flex flex-col md:flex-row items-center justify-between gap-2 text-[10px] sm:text-[11px]">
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
