import type { Locale } from './locale.model';

export interface PageMeta {
  readonly slug: string;
  readonly locale: Locale;
  readonly title: string;
  readonly description: string;
  readonly order: number;
  /** Photo id from photos.registry, shown as the page hero. */
  readonly hero?: string;
  readonly published: boolean;
  /** ISO date, e.g. '2026-07-14'. */
  readonly updated: string;
}

export interface Heading {
  readonly id: string;
  readonly level: 2 | 3;
  readonly text: string;
}

export interface PageContent {
  readonly meta: PageMeta;
  /** Pre-rendered HTML, produced by scripts/build-content.mjs. Inserted via innerHTML. */
  readonly html: string;
  readonly headings: readonly Heading[];
  /** Ids of every photo referenced on the page, in document order — used to drive the lightbox. */
  readonly photoIds: readonly string[];
}

/** Published pages per locale, ordered by `order`. Drives routes, nav, sitemap and prerender. */
export type ContentManifest = Record<Locale, readonly PageMeta[]>;

