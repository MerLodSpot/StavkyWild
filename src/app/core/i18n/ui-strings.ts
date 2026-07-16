import type { Locale } from '../models/locale.model';
import type { ThemeMode } from '../services/theme.service';

/**
 * Fixed UI chrome text (header, footer, lightbox, 404, …) — NOT page
 * content, which lives entirely in content/**\/*.md and is already
 * localized per stage 5/9. Mirrors the pattern in
 * scripts/lib/ui-strings.mjs (shortcode text on the Node/build side); this
 * is the Angular-side equivalent for component templates.
 *
 * AI-translated (en/de) alongside the content/en, content/de pages — not
 * reviewed by a native speaker of either language.
 */
export interface UiStrings {
  readonly siteName: string;
  readonly skipToContent: string;
  readonly mainNavAriaLabel: string;
  readonly galleryNavLabel: string;
  readonly localeSwitcherAriaLabel: string;
  readonly menuToggleAriaLabel: (open: boolean) => string;
  readonly menuToggleLabel: string;
  readonly themeModeText: Record<ThemeMode, string>;
  readonly themeToggleAriaLabel: (mode: ThemeMode) => string;
  readonly footerTagline: string;
  readonly footerDisclaimer: string;
  readonly footerGithubLinkText: string;
  readonly opensInNewTab: string;
  readonly footerVersion: (version: string) => string;
  readonly footerLastUpdated: (date: string) => string;
  readonly galleryTitle: string;
  readonly galleryDescription: string;
  readonly galleryEmpty: string;
  readonly openPhotoAriaLabel: (alt: string) => string;
  readonly lightboxClose: string;
  readonly lightboxPrev: string;
  readonly lightboxNext: string;
  readonly tocLabel: string;
  readonly tocAriaLabel: string;
  readonly notFoundTitle: string;
  readonly notFoundBody: string;
  readonly notFoundHomeLink: string;
}

export const UI_STRINGS: Record<Locale, UiStrings> = {
  uk: {
    siteName: 'Ставки',
    skipToContent: 'Перейти до основного вмісту',
    mainNavAriaLabel: 'Основна навігація',
    galleryNavLabel: 'Галерея',
    localeSwitcherAriaLabel: 'Вибір мови',
    menuToggleAriaLabel: (open) => (open ? 'Закрити меню' : 'Відкрити меню'),
    menuToggleLabel: 'Розділи',
    themeModeText: { auto: 'Авто', light: 'Світла', dark: 'Темна' },
    themeToggleAriaLabel: (mode) => {
      const next: Record<ThemeMode, string> = { auto: 'світлу', light: 'темну', dark: 'авто (за системою)' };
      const current: Record<ThemeMode, string> = { auto: 'авто', light: 'світла', dark: 'темна' };
      return `Тема оформлення: ${current[mode]}. Натисніть, щоб увімкнути ${next[mode]}`;
    },
    footerTagline: 'Ставки — польовий щоденник дикого урочища.',
    footerDisclaimer:
      'Матеріали на цьому сайті — особисті польові спостереження однієї людини, а не наукове дослідження. Гіпотези та оцінки ймовірності не підтверджені лабораторним аналізом чи фаховою експертизою — це припущення для обговорення, а не встановлені факти.',
    footerGithubLinkText: 'Код проєкту на GitHub',
    opensInNewTab: '(відкриється в новій вкладці)',
    footerVersion: (version) => `Версія ${version}`,
    footerLastUpdated: (date) => `Оновлено: ${date}`,
    galleryTitle: 'Галерея',
    galleryDescription: 'Усі фотографії з ділянки Ставки в одному місці.',
    galleryEmpty: 'Фото для цієї мови ще немає.',
    openPhotoAriaLabel: (alt) => `Відкрити фото на весь екран: ${alt}`,
    lightboxClose: 'Закрити',
    lightboxPrev: 'Попереднє фото',
    lightboxNext: 'Наступне фото',
    tocLabel: 'Зміст',
    tocAriaLabel: 'Зміст сторінки',
    notFoundTitle: 'Сторінку не знайдено',
    notFoundBody: 'Такої адреси немає — можливо, її змінили або ще не опублікували.',
    notFoundHomeLink: 'На головну',
  },
  en: {
    siteName: 'Stavky',
    skipToContent: 'Skip to main content',
    mainNavAriaLabel: 'Main navigation',
    galleryNavLabel: 'Gallery',
    localeSwitcherAriaLabel: 'Language selection',
    menuToggleAriaLabel: (open) => (open ? 'Close menu' : 'Open menu'),
    menuToggleLabel: 'Sections',
    themeModeText: { auto: 'Auto', light: 'Light', dark: 'Dark' },
    themeToggleAriaLabel: (mode) => {
      const next: Record<ThemeMode, string> = { auto: 'light', light: 'dark', dark: 'auto (system)' };
      const current: Record<ThemeMode, string> = { auto: 'auto', light: 'light', dark: 'dark' };
      return `Theme: ${current[mode]}. Click to switch to ${next[mode]}`;
    },
    footerTagline: 'Stavky — a field journal of a small wild patch of land.',
    footerDisclaimer:
      "The material on this site is one person's personal field observations, not a scientific study. The hypotheses and likelihood estimates are not confirmed by lab analysis or expert review — treat them as discussion points, not established facts.",
    footerGithubLinkText: 'Project code on GitHub',
    opensInNewTab: '(opens in a new tab)',
    footerVersion: (version) => `Version ${version}`,
    footerLastUpdated: (date) => `Last updated: ${date}`,
    galleryTitle: 'Gallery',
    galleryDescription: 'All photos from the Stavky site in one place.',
    galleryEmpty: 'No photos for this language yet.',
    openPhotoAriaLabel: (alt) => `Open photo in full screen: ${alt}`,
    lightboxClose: 'Close',
    lightboxPrev: 'Previous photo',
    lightboxNext: 'Next photo',
    tocLabel: 'Contents',
    tocAriaLabel: 'Page contents',
    notFoundTitle: 'Page not found',
    notFoundBody: "This address doesn't exist — it may have moved or isn't published yet.",
    notFoundHomeLink: 'Go to homepage',
  },
  de: {
    siteName: 'Stavky',
    skipToContent: 'Zum Hauptinhalt springen',
    mainNavAriaLabel: 'Hauptnavigation',
    galleryNavLabel: 'Galerie',
    localeSwitcherAriaLabel: 'Sprachauswahl',
    menuToggleAriaLabel: (open) => (open ? 'Menü schließen' : 'Menü öffnen'),
    menuToggleLabel: 'Kapitel',
    themeModeText: { auto: 'Auto', light: 'Hell', dark: 'Dunkel' },
    themeToggleAriaLabel: (mode) => {
      const next: Record<ThemeMode, string> = { auto: 'hell', light: 'dunkel', dark: 'auto (System)' };
      const current: Record<ThemeMode, string> = { auto: 'auto', light: 'hell', dark: 'dunkel' };
      return `Design: ${current[mode]}. Klicken, um zu ${next[mode]} zu wechseln`;
    },
    footerTagline: 'Stavky — ein Feldtagebuch eines kleinen wilden Fleckchens Natur.',
    footerDisclaimer:
      'Die Inhalte dieser Seite sind persönliche Feldbeobachtungen einer einzelnen Person, keine wissenschaftliche Untersuchung. Die Hypothesen und Wahrscheinlichkeitsangaben sind nicht durch Laboranalysen oder Fachgutachten bestätigt — sie sind eine Diskussionsgrundlage, keine gesicherten Fakten.',
    footerGithubLinkText: 'Projektcode auf GitHub',
    opensInNewTab: '(öffnet sich in einem neuen Tab)',
    footerVersion: (version) => `Version ${version}`,
    footerLastUpdated: (date) => `Zuletzt aktualisiert: ${date}`,
    galleryTitle: 'Galerie',
    galleryDescription: 'Alle Fotos vom Gelände Stavky an einem Ort.',
    galleryEmpty: 'Für diese Sprache gibt es noch keine Fotos.',
    openPhotoAriaLabel: (alt) => `Foto im Vollbildmodus öffnen: ${alt}`,
    lightboxClose: 'Schließen',
    lightboxPrev: 'Vorheriges Foto',
    lightboxNext: 'Nächstes Foto',
    tocLabel: 'Inhalt',
    tocAriaLabel: 'Seiteninhalt',
    notFoundTitle: 'Seite nicht gefunden',
    notFoundBody: 'Diese Adresse gibt es nicht — sie wurde vielleicht verschoben oder ist noch nicht veröffentlicht.',
    notFoundHomeLink: 'Zur Startseite',
  },
};
