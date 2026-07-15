import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { MANIFEST } from './core/content/generated/manifest';
import { expectNoA11yViolations } from './testing/axe';

// ARCHITECTURE.md §11: "axe на кожному маршруті". Runs against the full
// <app-root> shell (header/footer/skip-link + routed page), not just the
// routed component in isolation, so landmark/heading structure spanning the
// whole document is covered too.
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

  for (const page of MANIFEST.uk) {
    const url = page.slug === 'overview' ? '/uk' : `/uk/${page.slug}`;
    it(`${url} has no axe violations`, async () => {
      await checkRoute(url);
    });
  }

  it('/uk/gallery has no axe violations', async () => {
    await checkRoute('/uk/gallery');
  });

  it('/uk/does-not-exist (404) has no axe violations', async () => {
    await checkRoute('/uk/does-not-exist');
  });
});
