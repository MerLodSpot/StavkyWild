import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { UI_STRINGS } from '../../../core/i18n/ui-strings';
import { LightboxService } from '../../../core/services/lightbox.service';
import { LocaleService } from '../../../core/services/locale.service';
import { ContentService } from '../../../core/services/content.service';
import { PHOTOS } from '../../../core/content/photos.registry';

@Component({
  selector: 'app-lightbox',
  template: `
    <dialog #dialog class="lightbox" (close)="onDialogClose()" (keydown)="onKeydown($event)">
      @if (photo(); as p) {
        <button type="button" class="lightbox__close" (click)="close()" [attr.aria-label]="strings().lightboxClose">✕</button>
        @if (service.hasMultiple()) {
          <button type="button" class="lightbox__prev" (click)="service.prev()" [attr.aria-label]="strings().lightboxPrev">‹</button>
          <button type="button" class="lightbox__next" (click)="service.next()" [attr.aria-label]="strings().lightboxNext">›</button>
        }
        <figure>
          <img [src]="p.file" [alt]="p.alt" [width]="p.width" [height]="p.height" />
          @if (p.caption) {
            <figcaption>{{ p.caption }}</figcaption>
          }
        </figure>
      }
    </dialog>
  `,
  styleUrl: './lightbox.scss',
})
export class Lightbox {
  protected readonly service = inject(LightboxService);
  private readonly localeService = inject(LocaleService);
  private readonly content = inject(ContentService);

  private readonly dialogRef = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly strings = computed(() => UI_STRINGS[this.localeService.current()]);

  // <dialog> traps focus while open, but does NOT reliably restore it to the
  // trigger on close — verified empirically (it landed on <body>), so it's
  // tracked and restored by hand rather than trusted to be automatic.
  private lastFocusedElement: HTMLElement | null = null;

  protected readonly photo = computed(() => {
    const id = this.service.currentPhotoId();
    if (!id) return undefined;
    const asset = PHOTOS[id];
    const caption = this.content.captionFor(this.localeService.current(), id);
    if (!asset || !caption) return undefined;
    return { file: asset.file, width: asset.width, height: asset.height, alt: caption.alt, caption: caption.caption };
  });

  constructor() {
    effect(() => {
      const dialog = this.dialogRef().nativeElement;
      if (this.service.isOpen()) {
        if (!dialog.open) {
          this.lastFocusedElement = document.activeElement as HTMLElement | null;
          dialog.showModal();
        }
      } else if (dialog.open) {
        // Triggers the native 'close' event → onDialogClose() below, which
        // is the single place focus restoration and service sync happen.
        dialog.close();
      }
    });
  }

  protected close(): void {
    this.service.close();
  }

  protected onDialogClose(): void {
    // Fires both for our own close() (via the effect above) and for the
    // browser's native Esc handling — the one place to restore focus and
    // keep the service in sync either way.
    this.lastFocusedElement?.focus();
    this.lastFocusedElement = null;
    this.service.close();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.service.next();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.service.prev();
    }
  }
}
