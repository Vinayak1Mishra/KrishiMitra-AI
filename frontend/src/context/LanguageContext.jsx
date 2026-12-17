import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { storage } from '../lib/storage.js';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => (storage.get('krishimitra_lang') === 'en' ? 'en' : 'hi'));

  useEffect(() => {
    storage.set('krishimitra_lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  // tr('हिंदी', 'English') returns the text for the current language
  const tr = useCallback((hi, en) => (lang === 'hi' ? hi : en), [lang]);
  const value = useMemo(
    () => ({ lang, tr, toggleLang: () => setLang((l) => (l === 'hi' ? 'en' : 'hi')) }),
    [lang, tr],
  );
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);
