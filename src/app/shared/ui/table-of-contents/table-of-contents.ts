import { Component, input } from '@angular/core';
import type { Heading } from '../../../core/models/content.model';

@Component({
  selector: 'app-table-of-contents',
  template: `
    @if (headings().length > 1) {
      <nav class="toc" aria-label="Зміст сторінки">
        <p class="toc__label">Зміст</p>
        <ul>
          @for (h of headings(); track h.id) {
            <li [class.toc__item--sub]="h.level === 3">
              <a [href]="'#' + h.id">{{ h.text }}</a>
            </li>
          }
        </ul>
      </nav>
    }
  `,
  styleUrl: './table-of-contents.scss',
})
export class TableOfContents {
  readonly headings = input.required<readonly Heading[]>();
}
