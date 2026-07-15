import { TestBed } from '@angular/core/testing';
import type { Locale } from '../../../core/models/locale.model';
import type { PhotoCaption } from '../../../core/models/photo.model';
import { ContentService } from '../../../core/services/content.service';
import { LightboxService } from '../../../core/services/lightbox.service';
import { Lightbox } from './lightbox';

// 'panorama' is a real id from photos.registry.json (technical/stable data,
// unlike caption text) — the fake ContentService below supplies its caption
// so this test doesn't depend on what's actually authored in content/uk/*.md.
class FakeContentService {
  captionFor(_locale: Locale, photoId: string): PhotoCaption | undefined {
    return photoId === 'panorama' ? { alt: 'Панорама ділянки', caption: 'Панорама, червень 2026' } : undefined;
  }
}

// jsdom (as of the version pinned here) parses <dialog> as HTMLDialogElement
// but doesn't implement showModal()/close() — polyfill just enough of the
// real behavior (open state + a 'close' event) for the component under test,
// which is all Lightbox actually relies on.
beforeAll(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement): void {
      this.open = true;
    };
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement): void {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
  }
});

describe('Lightbox', () => {
  function render() {
    TestBed.configureTestingModule({ providers: [{ provide: ContentService, useClass: FakeContentService }] });
    const fixture = TestBed.createComponent(Lightbox);
    fixture.detectChanges();
    return { fixture, lightbox: TestBed.inject(LightboxService) };
  }

  it('renders no dialog content while closed', () => {
    const { fixture } = render();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('dialog')?.open).toBeFalsy();
    expect(el.querySelector('figure')).toBeNull();
  });

  it('shows the current photo with alt/caption when opened', () => {
    const { fixture, lightbox } = render();
    lightbox.open(['panorama'], 'panorama');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('dialog')?.open).toBe(true);
    expect(el.querySelector('img')?.getAttribute('alt')).toBe('Панорама ділянки');
    expect(el.querySelector('figcaption')?.textContent).toBe('Панорама, червень 2026');
  });

  it('hides prev/next controls for a single photo but shows them for multiple', () => {
    const { fixture, lightbox } = render();
    lightbox.open(['panorama'], 'panorama');
    fixture.detectChanges();
    let el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.lightbox__prev')).toBeNull();

    lightbox.open(['panorama', 'other'], 'panorama');
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.lightbox__prev')).toBeTruthy();
    expect(el.querySelector('.lightbox__next')).toBeTruthy();
  });

  it('ArrowRight/ArrowLeft on the dialog call service.next()/prev()', () => {
    const { fixture, lightbox } = render();
    lightbox.open(['panorama', 'other'], 'panorama');
    fixture.detectChanges();

    const dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(lightbox.currentPhotoId()).toBe('other');

    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(lightbox.currentPhotoId()).toBe('panorama');
  });

  it('closes and restores focus to the element that opened it', () => {
    const { fixture, lightbox } = render();
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();

    lightbox.open(['panorama'], 'panorama');
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.lightbox__close')!.click();
    fixture.detectChanges();

    expect(lightbox.isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });
});
