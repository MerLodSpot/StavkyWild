import { inject } from '@angular/core';
import { PrerenderFallback, RenderMode, type ServerRoute } from '@angular/ssr';
import { LOCALES } from './core/models/locale.model';
import { ContentService } from './core/services/content.service';

/**
 * A locale only gets prerendered pages once it has an "overview" — mirrors
 * localeMatch (app/core/guards/locale.guard.ts) so a locale is either fully
 * reachable or not reachable at all, never a mix.
 */
function localesWithContent(content: ContentService) {
  return LOCALES.filter((lang) => content.pageMeta(lang, 'overview') !== undefined);
}

export const serverRoutes: ServerRoute[] = [
  {
    path: '',
    renderMode: RenderMode.Prerender,
  },
  {
    path: ':lang',
    renderMode: RenderMode.Prerender,
    // No server exists at runtime to fall back to (outputMode: 'static') —
    // a path that isn't prerendered here simply isn't served.
    fallback: PrerenderFallback.None,
    async getPrerenderParams() {
      const content = inject(ContentService);
      return localesWithContent(content).map((lang) => ({ lang }));
    },
  },
  {
    path: ':lang/gallery',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.None,
    async getPrerenderParams() {
      const content = inject(ContentService);
      return localesWithContent(content).map((lang) => ({ lang }));
    },
  },
  {
    path: ':lang/:slug',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.None,
    async getPrerenderParams() {
      const content = inject(ContentService);
      return LOCALES.flatMap((lang) =>
        content
          .pagesFor(lang)
          .filter((p) => p.slug !== 'overview')
          .map((p) => ({ lang, slug: p.slug })),
      );
    },
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
