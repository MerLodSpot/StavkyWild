import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  template: `
    <footer class="site-footer">
      <p>Ставки — польовий щоденник дикого урочища.</p>
    </footer>
  `,
  styles: [
    `
      .site-footer {
        max-width: var(--measure);
        margin: var(--space-16) auto 0;
        padding: var(--space-8) var(--space-4) var(--space-12);
        border-top: var(--border-width) solid var(--color-limestone);
        font-family: var(--font-ui);
        font-size: var(--font-size-sm);
        color: var(--color-muted);
      }

      p {
        margin: 0;
      }
    `,
  ],
})
export class Footer {}
