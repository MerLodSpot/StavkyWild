import { Component, computed, inject } from '@angular/core';
import { UI_STRINGS } from '../../core/i18n/ui-strings';
import { LocaleService } from '../../core/services/locale.service';

@Component({
  selector: 'app-skip-link',
  template: `<a class="skip-link" href="#main-content">{{ strings().skipToContent }}</a>`,
  styles: [
    `
      .skip-link {
        position: absolute;
        top: -3rem;
        left: var(--space-4);
        z-index: 100;
        background: var(--color-ink);
        color: var(--color-paper);
        padding: var(--space-2) var(--space-4);
        border-radius: var(--radius-sm);
        text-decoration: none;
        transition: top 0.15s ease;
      }

      .skip-link:focus {
        top: var(--space-2);
      }
    `,
  ],
})
export class SkipLink {
  private readonly localeService = inject(LocaleService);
  protected readonly strings = computed(() => UI_STRINGS[this.localeService.current()]);
}
