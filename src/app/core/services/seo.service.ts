import { DOCUMENT, Service, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { LOCALES, type Locale } from '../models/locale.model';
import { SITE_URL } from '../config/site';
import { UI_STRINGS } from '../i18n/ui-strings';
import { ContentService } from './content.service';

const HREFLANG_ATTR = 'data-seo-hreflang';

@Service()
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly content = inject(ContentService);

  /** Sets title, description and hreflang alternates for the given locale/slug. */
  setPage(opts: { title: string; description: string; locale: Locale; slug: string }): void {
    this.title.setTitle(`${opts.title} — ${UI_STRINGS[opts.locale].siteName}`);
    this.meta.updateTag({ name: 'description', content: opts.description });
    this.setCanonical(opts.locale, opts.slug);
    this.setHreflang(opts.locale, opts.slug);
  }

  private absoluteUrl(locale: Locale, slug: string): string {
    const path = slug === 'overview' ? `/${locale}` : `/${locale}/${slug}`;
    return `${SITE_URL}${path}`;
  }

  private setCanonical(locale: Locale, slug: string): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', this.absoluteUrl(locale, slug));
  }

  private setHreflang(locale: Locale, slug: string): void {
    for (const existing of this.document.head.querySelectorAll(`link[${HREFLANG_ATTR}]`)) {
      existing.remove();
    }

    // Same slug across locales is only a real equivalent page once it's
    // actually published there — until stage 9, that's only ever `locale`
    // itself, so this degrades to a single self-referential tag for now.
    // "gallery" isn't markdown content (never in pageMeta) but exists
    // wherever "overview" does — same rule as core/guards/locale.guard.ts.
    const equivalents = LOCALES.filter((lang) => {
      if (lang === locale) return true;
      const lookupSlug = slug === 'gallery' ? 'overview' : slug;
      return this.content.pageMeta(lang, lookupSlug) !== undefined;
    });

    for (const lang of equivalents) {
      this.appendAlternate(lang, this.absoluteUrl(lang, slug));
    }
    // x-default points at the primary locale whenever it has this page.
    if (equivalents.includes('uk')) {
      this.appendAlternate('x-default', this.absoluteUrl('uk', slug));
    }
  }

  private appendAlternate(hreflang: string, href: string): void {
    const link = this.document.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('hreflang', hreflang);
    link.setAttribute('href', href);
    link.setAttribute(HREFLANG_ATTR, '');
    this.document.head.appendChild(link);
  }
}
