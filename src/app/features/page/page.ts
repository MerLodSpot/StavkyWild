import { Component, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import type { PageContent } from '../../core/models/content.model';
import { SeoService } from '../../core/services/seo.service';
import { MarkdownPage } from '../../shared/ui/markdown-page/markdown-page';
import { TableOfContents } from '../../shared/ui/table-of-contents/table-of-contents';

@Component({
  selector: 'app-page',
  imports: [MarkdownPage, TableOfContents],
  template: `
    @if (page(); as p) {
      <article class="md-page">
        <h1>{{ p.meta.title }}</h1>
        <app-table-of-contents [headings]="p.headings" />
        <app-markdown-page [html]="p.html" [photoIds]="p.photoIds" />
      </article>
    }
  `,
})
export class Page {
  private readonly route = inject(ActivatedRoute);
  private readonly seo = inject(SeoService);

  readonly page = toSignal(this.route.data.pipe(map((data) => data['page'] as PageContent)));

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
