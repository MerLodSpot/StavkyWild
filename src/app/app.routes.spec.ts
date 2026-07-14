import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { LocaleService } from './core/services/locale.service';
import { ContentService } from './core/services/content.service';
import type { Locale } from './core/models/locale.model';
import type { PageContent, PageMeta } from './core/models/content.model';
import { Page } from './features/page/page';
import { NotFound } from './features/not-found/not-found';

// The Angular unit-test runner has no `localStorage` global (Node, not
// jsdom) — stub a minimal in-memory implementation so LocaleService's
// persistence can actually be exercised here.
function fakeLocalStorage(): Storage {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
    clear: () => store.clear(),
    key: (index) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  } as Storage;
}

function meta(partial: Pick<PageMeta, 'slug' | 'title' | 'order'>): PageMeta {
  return {
    locale: 'uk',
    description: '',
    published: true,
    updated: '2026-07-14',
    ...partial,
  };
}

/**
 * Routing must not depend on whatever happens to be authored in content/ —
 * that changes constantly (stage 5 onward) and would make these tests
 * flaky/coupled to content authoring. Stub ContentService with a small,
 * fixed set of pages instead.
 */
class FakeContentService {
  private readonly pages: Record<Locale, PageMeta[]> = {
    uk: [meta({ slug: 'overview', title: 'Ставки', order: 1 }), meta({ slug: 'geology', title: 'Геологія', order: 2 })],
    en: [],
    de: [],
  };

  pagesFor(locale: Locale): readonly PageMeta[] {
    return this.pages[locale];
  }

  pageMeta(locale: Locale, slug: string): PageMeta | undefined {
    return this.pages[locale].find((p) => p.slug === slug);
  }

  async load(locale: Locale, slug: string): Promise<PageContent | undefined> {
    const found = this.pageMeta(locale, slug);
    return found ? { meta: found, html: `<p>${found.title}</p>`, headings: [], photoIds: [] } : undefined;
  }
}

describe('app.routes', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', fakeLocalStorage());
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: ContentService, useClass: FakeContentService }],
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('redirects "/" to the default locale when nothing is stored', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/');
    expect(TestBed.inject(Router).url).toBe('/uk');
  });

  it('redirects "/" to a previously chosen locale', async () => {
    localStorage.setItem('stavky-locale', 'en');
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/');
    // The fake ContentService has no "en" pages, so this exercises only the
    // redirect target, not a full page render (that lands on NotFound, which
    // is the correct outcome for a locale with no content yet).
    expect(TestBed.inject(Router).url).toBe('/en');
  });

  it('renders the overview page at the bare "/:lang"', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/uk', Page);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Ставки');
  });

  it('renders a content page at "/:lang/:slug"', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/uk/geology', Page);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Геологія');
  });

  it('sets LocaleService.current from the matched route', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/uk/geology');
    expect(TestBed.inject(LocaleService).current()).toBe('uk');
  });

  it('renders NotFound for an unpublished slug', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/uk/does-not-exist', NotFound);
    expect(harness.routeNativeElement).toBeTruthy();
  });

  it('renders NotFound for an unrecognized locale', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/xx', NotFound);
    expect(harness.routeNativeElement).toBeTruthy();
  });

  it('renders NotFound for a valid locale code that has no published content yet', async () => {
    // "en" is a real Locale, but has zero pages here — this must 404, not
    // crash the page resolver (see core/guards/locale.guard.ts).
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/en', NotFound);
    expect(harness.routeNativeElement).toBeTruthy();
  });

  it('renders NotFound for an unrecognized locale even with a known slug', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/xx/geology', NotFound);
    expect(harness.routeNativeElement).toBeTruthy();
  });
});
