import { Component, computed, effect, inject } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import type { PageContent } from '../../core/models/content.model';
import { SeoService } from '../../core/services/seo.service';
import { LocaleService } from '../../core/services/locale.service';
import { ContentService } from '../../core/services/content.service';
import { PHOTOS } from '../../core/content/photos.registry';
import { MarkdownPage } from '../../shared/ui/markdown-page/markdown-page';
import { TableOfContents } from '../../shared/ui/table-of-contents/table-of-contents';

@Component({
  selector: 'app-page',
  imports: [MarkdownPage, TableOfContents, NgOptimizedImage],
  template: `
    @if (page(); as p) {
      <article class="md-page">
        @for (h of heroList(); track h.file) {
          <figure class="page-hero">
            <img [ngSrc]="h.file" [width]="h.width" [height]="h.height" [alt]="h.alt" priority />
            <figcaption class="page-hero__title">
              <h1>{{ p.meta.title }}</h1>
            </figcaption>
          </figure>
        } @empty {
          <h1>{{ p.meta.title }}</h1>
        }
        <app-table-of-contents [headings]="p.headings" />
        <app-markdown-page [html]="p.html" [photoIds]="p.photoIds" />
      </article>
    }
  `,
  styleUrl: './page.scss',
})
export class Page {
  private readonly route = inject(ActivatedRoute);
  private readonly seo = inject(SeoService);
  private readonly localeService = inject(LocaleService);
  private readonly content = inject(ContentService);

  readonly page = toSignal(this.route.data.pipe(map((data) => data['page'] as PageContent)));

  readonly hero = computed(() => {
    const heroId = this.page()?.meta.hero;
    if (!heroId) return undefined;
    const asset = PHOTOS[heroId];
    const caption = this.content.captionFor(this.localeService.current(), heroId);
    if (!asset || !caption) return undefined;
    return { file: asset.file, width: asset.width, height: asset.height, alt: caption.alt };
  });

  // Rendered via @for (not @if), tracked by file: this component instance is
  // reused across "/:lang/:slug" navigations, so a plain @if would patch
  // width/height on the same <img>. NgOptimizedImage throws NG02953 for that
  // post-init change, which aborts the change-detection pass mid-way and
  // leaves the page showing a stale mix of old/new content until another
  // event retriggers CD. Tracking by file forces the <img> to be torn down
  // and recreated instead, so width/height are only ever set on creation.
  readonly heroList = computed(() => {
    const h = this.hero();
    return h ? [h] : [];
  });

  constructor() {
    effect(() => {
      const page = this.page();
      if (!page) return;
      this.seo.setPage({
        title: page.meta.title,
        description: page.meta.description,
        locale: page.meta.locale,
        slug: page.meta.slug,
      });
    });
  }
}
