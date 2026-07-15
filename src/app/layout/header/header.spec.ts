import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Locale } from '../../core/models/locale.model';
import type { PageMeta } from '../../core/models/content.model';
import { ContentService } from '../../core/services/content.service';
import { ThemeService } from '../../core/services/theme.service';
import { Header } from './header';

function meta(slug: string, title: string, order: number): PageMeta {
  return { slug, title, order, locale: 'uk', description: '', published: true, updated: '2026-07-14' };
}

class FakeContentService {
  constructor(private readonly pages: Record<Locale, PageMeta[]>) {}
  pagesFor(locale: Locale): readonly PageMeta[] {
    return this.pages[locale];
  }
  pageMeta(locale: Locale, slug: string): PageMeta | undefined {
    return this.pages[locale].find((p) => p.slug === slug);
  }
}

describe('Header', () => {
  function render(pages: Record<Locale, PageMeta[]>) {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: ContentService, useValue: new FakeContentService(pages) }],
    });
    const fixture = TestBed.createComponent(Header);
    fixture.detectChanges();
    return fixture;
  }

  it('lists published pages except overview, plus a fixed Галерея link', () => {
    const fixture = render({
      uk: [meta('overview', 'Ставки', 1), meta('geology', 'Геологія', 2)],
      en: [],
      de: [],
    });
    const links = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.site-header__nav a')).map(
      (a) => a.textContent?.trim(),
    );
    expect(links).toEqual(['Геологія', 'Галерея']);
  });

  it('hides the locale switcher when only one locale has any content', () => {
    const fixture = render({ uk: [meta('overview', 'Ставки', 1)], en: [], de: [] });
    expect((fixture.nativeElement as HTMLElement).querySelector('.site-header__locales')).toBeNull();
  });

  it('shows the locale switcher and marks the current locale when more than one locale has content', () => {
    const fixture = render({
      uk: [meta('overview', 'Ставки', 1)],
      en: [meta('overview', 'Stavky', 1)],
      de: [],
    });
    const current = (fixture.nativeElement as HTMLElement).querySelector('.site-header__locales a[aria-current="true"]');
    expect(current?.textContent?.trim()).toBe('Українська');
  });

  it('cycles the theme mode and updates the toggle label on click', () => {
    const fixture = render({ uk: [meta('overview', 'Ставки', 1)], en: [], de: [] });
    const theme = TestBed.inject(ThemeService);
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.site-header__theme-toggle')!;

    expect(theme.mode()).toBe('auto');
    button.click();
    fixture.detectChanges();
    expect(theme.mode()).toBe('light');
    expect(button.getAttribute('aria-label')).toContain('світла');

    button.click();
    fixture.detectChanges();
    expect(theme.mode()).toBe('dark');
  });
});
