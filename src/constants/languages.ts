export type SummaryLanguageId = 'Tamil' | 'Sinhala' | 'Simple English';

export interface LanguageOption {
  id: SummaryLanguageId;
  label: string;
  nativeLabel: string;
  shortCode: string;
  description: string;
  scriptFamily: 'tamil' | 'sinhala' | 'latin';
}

/**
 * Centralized language registry so additional study languages can be added
 * in one place without duplicating labels or script metadata across views.
 */
export const SUPPORTED_LANGUAGES: readonly LanguageOption[] = [
  {
    id: 'Tamil',
    label: 'Tamil',
    nativeLabel: 'தமிழ்',
    shortCode: 'TA',
    description: 'Academic Tamil with key English terms in brackets',
    scriptFamily: 'tamil',
  },
  {
    id: 'Sinhala',
    label: 'Sinhala',
    nativeLabel: 'සිංහල',
    shortCode: 'SI',
    description: 'Academic Sinhala with key English terms in brackets',
    scriptFamily: 'sinhala',
  },
  {
    id: 'Simple English',
    label: 'Simple English',
    nativeLabel: 'English',
    shortCode: 'EN',
    description: 'Clear, student-friendly English explanations',
    scriptFamily: 'latin',
  },
] as const;

export const DEFAULT_SUMMARY_LANGUAGE: SummaryLanguageId = 'Tamil';

export function isSupportedLanguage(value: string | null | undefined): value is SummaryLanguageId {
  return SUPPORTED_LANGUAGES.some((lang) => lang.id === value);
}

export function getLanguageMeta(id: string): LanguageOption | undefined {
  return SUPPORTED_LANGUAGES.find((lang) => lang.id === id);
}
