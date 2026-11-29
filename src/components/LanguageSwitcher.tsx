import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { AppLanguage, LANGUAGE_OPTIONS } from '../i18n/translations';

interface LanguageSwitcherProps {
  variant?: 'header-dark' | 'header-light' | 'settings-grid';
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  variant = 'header-dark',
}) => {
  const { language, setLanguage } = useLanguage();

  if (variant === 'settings-grid') {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
        {LANGUAGE_OPTIONS.map((opt) => {
          const isSelected = language === opt.code;
          return (
            <button
              key={opt.code}
              type="button"
              onClick={() => setLanguage(opt.code)}
              className={`px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-xl border text-start transition-all cursor-pointer flex items-center justify-between gap-1.5 min-w-0 ${
                isSelected
                  ? 'bg-gradient-to-b from-emerald-500 to-emerald-700 text-white border-emerald-600 border-b-4 border-b-emerald-900 shadow-sm'
                  : 'bg-white text-slate-800 border-slate-300 border-b-2 hover:bg-slate-50'
              }`}
            >
              <div className="min-w-0">
                <span className="text-xs sm:text-sm font-bold block truncate">{opt.nativeName}</span>
                <span
                  className={`text-[10px] sm:text-[11px] block truncate ${
                    isSelected ? 'text-emerald-100' : 'text-slate-500'
                  }`}
                >
                  {opt.englishName}
                </span>
              </div>
              <span
                className={`text-[9px] sm:text-[10px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {opt.shortLabel}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  const isLight = variant === 'header-light';

  return (
    <div className="inline-flex items-center gap-1 sm:gap-1.5 shrink-0">
      <Globe
        className={`w-3.5 h-3.5 shrink-0 ${
          isLight ? 'text-slate-600' : 'text-emerald-300'
        }`}
        aria-hidden="true"
      />
      <select
        aria-label="Select language"
        value={language}
        onChange={(e) => setLanguage(e.target.value as AppLanguage)}
        className={`px-1.5 sm:px-2 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold rounded-lg sm:rounded-xl border transition-colors cursor-pointer focus:outline-none max-w-[92px] xs:max-w-[110px] sm:max-w-none truncate ${
          isLight
            ? 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
            : 'bg-slate-800/90 text-white border-white/20 hover:bg-slate-700'
        }`}
      >
        {LANGUAGE_OPTIONS.map((opt) => (
          <option key={opt.code} value={opt.code} className="text-slate-900 bg-white">
            {opt.nativeName} ({opt.shortLabel})
          </option>
        ))}
      </select>
    </div>
  );
};
