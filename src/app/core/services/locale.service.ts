import { Service, signal } from '@angular/core';
import { DEFAULT_LOCALE, isLocale, type Locale } from '../models/locale.model';

const STORAGE_KEY = 'stavky-locale';

@Service()
export class LocaleService {
  /** The locale of the currently active route. Set by page components on activation. */
  readonly current = signal<Locale>(DEFAULT_LOCALE);

  setLocale(locale: Locale): void {
    this.current.set(locale);
    this.persist(locale);
  }

  /** Used by the "/" redirect to decide which locale to send a first-time visitor to. */
  getPreferredLocale(): Locale {
    const stored = this.readStorage();
    return stored ?? DEFAULT_LOCALE;
  }

  private persist(locale: Locale): void {
    try {
      localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // localStorage unavailable (private browsing, prerender) — the
      // in-memory signal above still works for the current session.
    }
  }

  private readStorage(): Locale | null {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored && isLocale(stored) ? stored : null;
    } catch {
      return null;
    }
  }
}
