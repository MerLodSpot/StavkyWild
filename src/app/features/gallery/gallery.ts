import { Component, computed, effect, inject } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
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
      <h1>Галерея</h1>
      @if (photos().length > 0) {
        <ul class="gallery-grid">
          @for (photo of photos(); track photo.id) {
            <li>
              <button
                type="button"
                class="gallery-grid__trigger"
                (click)="openPhoto(photo.id)"
                [attr.aria-label]="'Відкрити фото на весь екран: ' + photo.alt"
              >
                <img [ngSrc]="photo.file" [width]="photo.width" [height]="photo.height" [alt]="photo.alt" />
              </button>
            </li>
          }
        </ul>
      } @else {
        <p>Фото для цієї мови ще немає.</p>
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

  constructor() {
    effect(() => {
      this.seo.setPage({
        title: 'Галерея',
        description: 'Усі фотографії з ділянки Ставки в одному місці.',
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
