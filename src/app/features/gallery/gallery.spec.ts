import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Locale } from '../../core/models/locale.model';
import type { PhotoCaption } from '../../core/models/photo.model';
import { UI_STRINGS } from '../../core/i18n/ui-strings';
import { ContentService } from '../../core/services/content.service';
import { LocaleService } from '../../core/services/locale.service';
import { LightboxService } from '../../core/services/lightbox.service';
import { Gallery } from './gallery';

// 'panorama' and 'limestone-sample' are real ids from photos.registry.json —
// technical/stable, unlike the caption text which changes as content.uk/*.md
// is edited. Only these two get a fake caption below, so only these two
// should ever appear in the gallery regardless of what's really in the
// registry.
class FakeContentService {
  // SeoService.setHreflang (invoked by Gallery's effect) needs this too.
  pageMeta(): undefined {
    return undefined;
  }

  captionFor(_locale: Locale, photoId: string): PhotoCaption | undefined {
    if (photoId === 'panorama') return { alt: 'Панорама ділянки', caption: 'Панорама' };
    if (photoId === 'limestone-sample') return { alt: 'Зразок каменю', caption: 'Камінь' };
    return undefined;
  }
}

describe('Gallery', () => {
  function render() {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: ContentService, useClass: FakeContentService }],
    });
    const fixture = TestBed.createComponent(Gallery);
    fixture.detectChanges();
    return fixture;
  }

  it('shows only photos that have a caption for the current locale', () => {
    const fixture = render();
    const images = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('img')).map((img) =>
      img.getAttribute('alt'),
    );
    expect(images.sort()).toEqual(['Зразок каменю', 'Панорама ділянки'].sort());
  });

  it('opens the lightbox with the full shown photo list when a photo is clicked', () => {
    const fixture = render();
    const lightbox = TestBed.inject(LightboxService);
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.gallery-grid__trigger');

    buttons[0].click();

    expect(lightbox.isOpen()).toBe(true);
    expect(lightbox.hasMultiple()).toBe(true);
  });

  it('shows an empty-state message when the locale has no captioned photos', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ContentService, useValue: { captionFor: () => undefined, pageMeta: () => undefined } },
      ],
    });
    const fixture = TestBed.createComponent(Gallery);
    TestBed.inject(LocaleService).setLocale('en');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.gallery-grid')).toBeNull();
    expect(el.textContent).toContain(UI_STRINGS.en.galleryEmpty);
  });
});
