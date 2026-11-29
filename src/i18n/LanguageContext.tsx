import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AppLanguage,
  LANGUAGE_OPTIONS,
  TRANSLATIONS,
  TranslationStrings,
} from './translations';

interface LanguageContextValue {
  language: AppLanguage;
  dir: 'ltr' | 'rtl';
  setLanguage: (lang: AppLanguage) => void;
  t: TranslationStrings;
}

const STORAGE_KEY = 'masar_app_language';

function readStoredLanguage(): AppLanguage {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'en' || raw === 'ar' || raw === 'ur' || raw === 'hi') {
      return raw;
    }
  } catch {
    // Ignore localStorage access error
  }
  return 'en';
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  dir: 'ltr',
  setLanguage: () => {},
  t: TRANSLATIONS.en,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<AppLanguage>(() => readStoredLanguage());

  const activeOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) ?? LANGUAGE_OPTIONS[0];

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = activeOption.dir;
    try {
      window.localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage error
    }
  }, [language, activeOption.dir]);

  const setLanguage = (nextLang: AppLanguage) => {
    setLanguageState(nextLang);
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        dir: activeOption.dir,
        setLanguage,
        t: TRANSLATIONS[language],
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
