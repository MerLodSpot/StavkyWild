export type Locale = 'uk' | 'en' | 'de';

export const LOCALES: readonly Locale[] = ['uk', 'en', 'de'];

export const DEFAULT_LOCALE: Locale = 'uk';

export const LOCALE_NAMES: Record<Locale, string> = {
  uk: 'Українська',
  en: 'English',
  de: 'Deutsch',
};

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}
