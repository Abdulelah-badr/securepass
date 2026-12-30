// Minimal i18n (FR-10.7): English and Arabic with right-to-left layout.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import ar from './ar.js';
import en from './en.js';

const DICTIONARIES = { en, ar };
const I18nContext = createContext(null);

function lookup(dict, key) {
  return key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), dict);
}

function readStoredLang() {
  try {
    return localStorage.getItem('sp_lang') === 'ar' ? 'ar' : 'en';
  } catch {
    return 'en';
  }
}

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(readStoredLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem('sp_lang', lang);
    } catch { /* storage unavailable: preference lasts for this visit only */ }
  }, [lang]);

  const t = useCallback((key, vars) => {
    let text = lookup(DICTIONARIES[lang], key) ?? lookup(en, key) ?? key;
    if (typeof text === 'string' && vars) {
      for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`{${k}}`, String(v));
    }
    return text;
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, t, toggle: () => setLang((l) => (l === 'en' ? 'ar' : 'en')) }), [lang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
