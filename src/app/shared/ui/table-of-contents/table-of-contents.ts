import { Component, computed, inject, input } from '@angular/core';
import type { Heading } from '../../../core/models/content.model';
import { UI_STRINGS } from '../../../core/i18n/ui-strings';
import { LocaleService } from '../../../core/services/locale.service';

@Component({
  selector: 'app-table-of-contents',
  template: `
    @if (headings().length > 1) {
      <nav class="toc" [attr.aria-label]="strings().tocAriaLabel">
        <p class="toc__label">{{ strings().tocLabel }}</p>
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

  private readonly localeService = inject(LocaleService);
  protected readonly strings = computed(() => UI_STRINGS[this.localeService.current()]);
}
