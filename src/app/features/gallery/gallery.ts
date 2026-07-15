import { Component, computed, effect, inject } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { UI_STRINGS } from '../../core/i18n/ui-strings';
import { LocaleService } from '../../core/services/locale.service';
import { ContentService } from '../../core/services/content.service';
import { LightboxService } from '../../core/services/lightbox.service';
import { SeoService } from '../../core/services/seo.service';
import { PHOTOS } from '../../core/content/photos.registry';

interface GalleryPhoto {
  readonly id: string;
  readonly file: string;
  readonly width: number;
  readonly height: number;
  readonly alt: string;
}

@Component({
  selector: 'app-gallery',
  imports: [NgOptimizedImage],
  template: `
    <div class="gallery-page">
      <h1>{{ strings().galleryTitle }}</h1>
      @if (photos().length > 0) {
        <ul class="gallery-grid">
          @for (photo of photos(); track photo.id) {
            <li>
              <button
                type="button"
                class="gallery-grid__trigger"
                (click)="openPhoto(photo.id)"
                [attr.aria-label]="strings().openPhotoAriaLabel(photo.alt)"
              >
                <img [ngSrc]="photo.file" [width]="photo.width" [height]="photo.height" [alt]="photo.alt" />
              </button>
            </li>
          }
        </ul>
      } @else {
        <p>{{ strings().galleryEmpty }}</p>
      }
    </div>
  `,
  styleUrl: './gallery.scss',
})
export class Gallery {
  private readonly localeService = inject(LocaleService);
  private readonly content = inject(ContentService);
  private readonly lightbox = inject(LightboxService);
  private readonly seo = inject(SeoService);

  protected readonly strings = computed(() => UI_STRINGS[this.localeService.current()]);

  constructor() {
    effect(() => {
      const strings = this.strings();
      this.seo.setPage({
        title: strings.galleryTitle,
        description: strings.galleryDescription,
        locale: this.localeService.current(),
        slug: 'gallery',
      });
    });
  }

  // Only photos with a caption for the active locale are shown — a photo
  // only gets a caption once some published page in that locale uses it
  // (see scripts/lib/content-pipeline.mjs), so this degrades to an empty
  // gallery for a locale with no content yet instead of showing alt-less images.
  readonly photos = computed<readonly GalleryPhoto[]>(() => {
    const locale = this.localeService.current();
    return Object.values(PHOTOS)
      .map((asset) => {
        const caption = this.content.captionFor(locale, asset.id);
        return caption ? { id: asset.id, file: asset.file, width: asset.width, height: asset.height, alt: caption.alt } : undefined;
      })
      .filter((p): p is GalleryPhoto => p !== undefined);
  });

  protected openPhoto(id: string): void {
    this.lightbox.open(
      this.photos().map((p) => p.id),
      id,
    );
  }
}
