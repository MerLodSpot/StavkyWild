import { inject } from '@angular/core';
import type { ResolveFn } from '@angular/router';
import type { Locale } from '../models/locale.model';
import type { PageContent } from '../models/content.model';
import { ContentService } from '../services/content.service';

/**
 * Loads the markdown-derived page for the matched `lang`/`slug`. The `/:lang`
 * route (the per-locale overview) has no `:slug` segment, so it supplies the
 * slug via static route `data` instead — see app.routes.ts.
 */
export const pageContentResolver: ResolveFn<PageContent> = async (route) => {
  const locale = route.paramMap.get('lang') as Locale;
  const slug = route.paramMap.get('slug') ?? (route.data['slug'] as string);

  const page = await inject(ContentService).load(locale, slug);
  if (!page) {
    // Unreachable in practice: localeMatch/localeSlugMatch already verified
    // this (locale, slug) pair is published before this resolver ever runs.
    throw new Error(`No published content for "${locale}/${slug}" — content and route guards are out of sync`);
  }
  return page;
};
