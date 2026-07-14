// Fixed UI chrome text emitted by shortcode renderers (badges, aria-labels).
// This is NOT page content — page content lives entirely in content/**/*.md.
// Every locale in locale.model.ts (ALL_LOCALES below) must have an entry here;
// content-pipeline.mjs asserts this at load time so a new locale can't ship
// without these strings.

export const ALL_LOCALES = ['uk', 'en', 'de'];

export const UI_STRINGS = {
  uk: {
    openPhoto: 'Відкрити фото на весь екран',
    hypothesisLabel: 'Гіпотеза',
    probabilityText: (n) => `Імовірність приблизно ${n} відсотків.`,
    warningLabel: 'Попередження',
    noteLabel: 'Примітка',
    checklistDone: '(виконано)',
  },
  en: {
    openPhoto: 'Open photo in full screen',
    hypothesisLabel: 'Hypothesis',
    probabilityText: (n) => `Estimated likelihood: about ${n} percent.`,
    warningLabel: 'Warning',
    noteLabel: 'Note',
    checklistDone: '(done)',
  },
  de: {
    openPhoto: 'Foto im Vollbildmodus öffnen',
    hypothesisLabel: 'Hypothese',
    probabilityText: (n) => `Geschätzte Wahrscheinlichkeit: etwa ${n} Prozent.`,
    warningLabel: 'Warnung',
    noteLabel: 'Hinweis',
    checklistDone: '(erledigt)',
  },
};

for (const locale of ALL_LOCALES) {
  if (!UI_STRINGS[locale]) {
    throw new Error(`UI_STRINGS is missing an entry for locale "${locale}" (scripts/lib/ui-strings.mjs)`);
  }
}
