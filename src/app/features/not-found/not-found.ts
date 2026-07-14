import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DEFAULT_LOCALE } from '../../core/models/locale.model';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <div class="not-found">
      <h1>Сторінку не знайдено</h1>
      <p>Такої адреси немає — можливо, її змінили або ще не опублікували.</p>
      <a [routerLink]="['/', defaultLocale]">На головну</a>
    </div>
  `,
  styles: [
    `
      .not-found {
        max-width: var(--measure);
        margin: var(--space-16) auto;
        padding: 0 var(--space-4);
        text-align: center;
      }
    `,
  ],
})
export class NotFound {
  protected readonly defaultLocale = DEFAULT_LOCALE;
}
