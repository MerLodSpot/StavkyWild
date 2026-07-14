import { inject } from '@angular/core';
import type { Routes } from '@angular/router';
import { localeMatch, localeSlugMatch } from './core/guards/locale.guard';
import { localeResolver } from './core/resolvers/locale.resolver';
import { pageContentResolver } from './core/resolvers/page-content.resolver';
import { LocaleService } from './core/services/locale.service';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: () => `/${inject(LocaleService).getPreferredLocale()}`,
  },
  {
    // The per-locale overview lives at the bare "/:lang" (no "/overview"
    // suffix) — the slug is supplied via route data since there's no
    // ":slug" segment to read it from.
    path: ':lang',
    canMatch: [localeMatch],
    data: { slug: 'overview' },
    resolve: { lang: localeResolver, page: pageContentResolver },
    loadComponent: () => import('./features/page/page').then((m) => m.Page),
  },
  {
    // Not markdown content — reuses localeMatch (not localeSlugMatch) so it
    // requires the same bar as any other page: the locale must actually
    // have content (an "overview") before its gallery is reachable.
    path: ':lang/gallery',
    canMatch: [localeMatch],
    resolve: { lang: localeResolver },
    loadComponent: () => import('./features/gallery/gallery').then((m) => m.Gallery),
  },
  {
    path: ':lang/:slug',
    canMatch: [localeSlugMatch],
    resolve: { lang: localeResolver, page: pageContentResolver },
    loadComponent: () => import('./features/page/page').then((m) => m.Page),
  },
  {
    path: '**',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
  },
];
