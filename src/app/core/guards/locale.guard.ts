import { inject } from '@angular/core';
import type { CanMatchFn } from '@angular/router';
import { isLocale } from '../models/locale.model';
import { ContentService } from '../services/content.service';

/**
 * Matches `/:lang` (the per-locale overview). A syntactically valid locale
 * isn't enough — `en`/`de` exist as codes before their content does (stage
 * 9), so this also requires an "overview" page to actually be published for
 * that locale. Otherwise this falls through to `**` (404) instead of the
 * page resolver crashing on a page that doesn't exist yet.
 */
export const localeMatch: CanMatchFn = (_route, segments) => {
  const lang = segments[0]?.path;
  if (!lang || !isLocale(lang)) return false;
  return inject(ContentService).pageMeta(lang, 'overview') !== undefined;
};

/** Matches `/:lang/:slug` — true only when the locale is valid AND the slug is a published page. */
export const localeSlugMatch: CanMatchFn = (_route, segments) => {
  const [lang, slug] = segments;
  if (!lang || !slug || !isLocale(lang.path)) return false;
  return inject(ContentService).pageMeta(lang.path, slug.path) !== undefined;
};
