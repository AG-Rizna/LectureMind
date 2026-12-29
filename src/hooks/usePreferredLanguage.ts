import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_SUMMARY_LANGUAGE,
  isSupportedLanguage,
  type SummaryLanguageId,
} from '../constants/languages';

const STORAGE_KEY = 'lecturemind_preferred_language';
const SYNC_EVENT = 'lecturemind:preferred-language-change';

export function readPreferredLanguage(): SummaryLanguageId {
  if (typeof window === 'undefined') return DEFAULT_SUMMARY_LANGUAGE;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isSupportedLanguage(saved) ? saved : DEFAULT_SUMMARY_LANGUAGE;
  } catch {
    return DEFAULT_SUMMARY_LANGUAGE;
  }
}

export function usePreferredLanguage(): [SummaryLanguageId, (lang: SummaryLanguageId) => void] {
  const [language, setLanguageState] = useState<SummaryLanguageId>(() => readPreferredLanguage());

  useEffect(() => {
    const onSync = (event: Event) => {
      const next = (event as CustomEvent<string>).detail;
      if (isSupportedLanguage(next)) {
        setLanguageState(next);
      }
    };
    window.addEventListener(SYNC_EVENT, onSync);
    return () => window.removeEventListener(SYNC_EVENT, onSync);
  }, []);

  const setLanguage = useCallback((next: SummaryLanguageId) => {
    setLanguageState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: next }));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, []);

  return [language, setLanguage];
}
