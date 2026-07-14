import { Service } from '@angular/core';
import type { Locale } from '../models/locale.model';
import type { PageContent, PageMeta } from '../models/content.model';
import type { PhotoCaption } from '../models/photo.model';
import { MANIFEST } from '../content/generated/manifest';
import { PAGE_LOADERS } from '../content/generated/loaders';
import { PHOTO_CAPTIONS as UK_CAPTIONS } from '../content/generated/uk/photo-captions';
import { PHOTO_CAPTIONS as EN_CAPTIONS } from '../content/generated/en/photo-captions';
import { PHOTO_CAPTIONS as DE_CAPTIONS } from '../content/generated/de/photo-captions';

// Small (a couple KB per locale at most) and needed by both the header and
// the gallery outside any single page's lazy chunk, so all locales load
// eagerly rather than each page carrying its own copy.
const CAPTIONS: Record<Locale, Record<string, PhotoCaption>> = {
  uk: UK_CAPTIONS,
  en: EN_CAPTIONS,
  de: DE_CAPTIONS,
};

@Service()
export class ContentService {
  /** Published pages for a locale, in display order. Drives nav and route matching. */
  pagesFor(locale: Locale): readonly PageMeta[] {
    return MANIFEST[locale];
  }

  pageMeta(locale: Locale, slug: string): PageMeta | undefined {
    return MANIFEST[locale].find((page) => page.slug === slug);
  }

  /** Resolves to `undefined` if the page isn't published (or doesn't exist). */
  load(locale: Locale, slug: string): Promise<PageContent | undefined> {
    return PAGE_LOADERS[`${locale}/${slug}`]?.() ?? Promise.resolve(undefined);
  }

  /** `undefined` if this photo hasn't been used anywhere in that locale's published content yet. */
  captionFor(locale: Locale, photoId: string): PhotoCaption | undefined {
    return CAPTIONS[locale][photoId];
  }
}
