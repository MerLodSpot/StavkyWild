import { TestBed } from '@angular/core/testing';
import { LightboxService } from '../../../core/services/lightbox.service';
import { MarkdownPage } from './markdown-page';

describe('MarkdownPage', () => {
  function render(html: string, photoIds: readonly string[] = []) {
    const fixture = TestBed.createComponent(MarkdownPage);
    fixture.componentRef.setInput('html', html);
    fixture.componentRef.setInput('photoIds', photoIds);
    fixture.detectChanges();
    return fixture;
  }

  it('renders the given HTML via innerHTML', () => {
    const fixture = render('<p>Привіт</p>');
    expect((fixture.nativeElement as HTMLElement).querySelector('p')?.textContent).toBe('Привіт');
  });

  it('opens the lightbox with the clicked photo id when a [data-lightbox] trigger is clicked', () => {
    const html = '<button type="button" data-lightbox="panorama"><img alt="Панорама"></button>';
    const fixture = render(html, ['panorama', 'other']);
    const lightbox = TestBed.inject(LightboxService);

    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();

    expect(lightbox.isOpen()).toBe(true);
    expect(lightbox.currentPhotoId()).toBe('panorama');
  });

  it('ignores clicks that do not land on a [data-lightbox] trigger', () => {
    const fixture = render('<p data-not-lightbox="x">text</p>', ['panorama']);
    const lightbox = TestBed.inject(LightboxService);

    (fixture.nativeElement as HTMLElement).querySelector('p')!.click();

    expect(lightbox.isOpen()).toBe(false);
  });

  it('stops listening after the component is destroyed', () => {
    const html = '<button type="button" data-lightbox="panorama"></button>';
    const fixture = render(html, ['panorama']);
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    fixture.destroy();

    button.click();

    expect(TestBed.inject(LightboxService).isOpen()).toBe(false);
  });
});
