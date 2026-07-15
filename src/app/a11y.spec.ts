import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { MANIFEST } from './core/content/generated/manifest';
import { LOCALES } from './core/models/locale.model';
import { expectNoA11yViolations } from './testing/axe';

// ARCHITECTURE.md §11: "axe на кожному маршруті". Runs against the full
// <app-root> shell (header/footer/skip-link + routed page), not just the
// routed component in isolation, so landmark/heading structure spanning the
// whole document is covered too. Covers every locale that has content
// (stage 9: uk, en, de), not just uk.
describe('accessibility (axe) per route', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    });
  });

  async function checkRoute(url: string): Promise<void> {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
    await expectNoA11yViolations(fixture.nativeElement);
  }

  for (const locale of LOCALES) {
    const pages = MANIFEST[locale];
    if (pages.length === 0) continue; // no content yet for this locale

    for (const page of pages) {
      const url = page.slug === 'overview' ? `/${locale}` : `/${locale}/${page.slug}`;
      it(`${url} has no axe violations`, async () => {
        await checkRoute(url);
      });
    }

    it(`/${locale}/gallery has no axe violations`, async () => {
      await checkRoute(`/${locale}/gallery`);
    });
  }

  it('/uk/does-not-exist (404) has no axe violations', async () => {
    await checkRoute('/uk/does-not-exist');
  });
});
