import { Service, computed, effect, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark' | 'auto';

const STORAGE_KEY = 'stavky-theme';
const MODES: readonly ThemeMode[] = ['auto', 'light', 'dark'];

// Prerender runs this code in Node (no DOM) — see ARCHITECTURE.md §10.2 — and
// jsdom in unit tests has `document`/`window` but not `matchMedia`. Both need
// their own guard rather than one blanket "is this a browser" check.
const isBrowser = typeof document !== 'undefined';
const hasMatchMedia = isBrowser && typeof window.matchMedia === 'function';

@Service()
export class ThemeService {
  readonly mode = signal<ThemeMode>(this.readStorage() ?? 'auto');

  private readonly systemPrefersDark = signal(
    hasMatchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : false,
  );

  /** Whether the dark palette is actually showing right now, resolving 'auto'. */
  readonly isDark = computed(() => this.mode() === 'dark' || (this.mode() === 'auto' && this.systemPrefersDark()));

  constructor() {
    if (hasMatchMedia) {
      window
        .matchMedia('(prefers-color-scheme: dark)')
        .addEventListener('change', (event) => this.systemPrefersDark.set(event.matches));
    }

    effect(() => {
      if (!isBrowser) return;
      const mode = this.mode();
      if (mode === 'auto') {
        document.documentElement.removeAttribute('data-theme');
      } else {
        document.documentElement.setAttribute('data-theme', mode);
      }
    });
  }

  /** Cycles auto → light → dark → auto, driven by the header toggle button. */
  cycle(): void {
    const next = MODES[(MODES.indexOf(this.mode()) + 1) % MODES.length];
    this.mode.set(next);
    this.persist(next);
  }

  private persist(mode: ThemeMode): void {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // localStorage unavailable (private browsing, prerender) — the
      // in-memory signal above still works for the current session.
    }
  }

  private readStorage(): ThemeMode | null {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored === 'light' || stored === 'dark' || stored === 'auto' ? stored : null;
    } catch {
      return null;
    }
  }
}
