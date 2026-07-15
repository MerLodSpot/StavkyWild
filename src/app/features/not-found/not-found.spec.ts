import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { UI_STRINGS } from '../../core/i18n/ui-strings';
import { NotFound } from './not-found';

describe('NotFound', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', component: NotFound }])],
    });
  });

  it('shows uk text for an unrecognized locale (falls back to the default)', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/xx');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(UI_STRINGS.uk.notFoundTitle);
  });

  it('shows en text for a real but unpublished en path', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/en/does-not-exist');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(UI_STRINGS.en.notFoundTitle);
  });

  it('links "home" to the detected locale, not always the default', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/de/geology');
    expect(harness.routeNativeElement?.querySelector('a')?.getAttribute('href')).toBe('/de');
  });

  it('falls back to the default locale for a bare unmatched path', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/');
    expect(TestBed.inject(Router).url).toBe('/');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(UI_STRINGS.uk.notFoundTitle);
  });
});
