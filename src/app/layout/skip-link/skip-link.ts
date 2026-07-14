import { Component } from '@angular/core';

@Component({
  selector: 'app-skip-link',
  template: `<a class="skip-link" href="#main-content">Перейти до основного вмісту</a>`,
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
export class SkipLink {}
