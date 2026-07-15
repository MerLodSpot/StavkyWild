import { Component, computed, inject } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { DEFAULT_LOCALE, isLocale } from '../../core/models/locale.model';
import { UI_STRINGS } from '../../core/i18n/ui-strings';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <div class="not-found">
      <h1>{{ strings().notFoundTitle }}</h1>
      <p>{{ strings().notFoundBody }}</p>
      <a [routerLink]="['/', locale()]">{{ strings().notFoundHomeLink }}</a>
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
  private readonly router = inject(Router);

  // This route only matches when nothing more specific did (see
  // app.routes.ts) — for a syntactically valid but unpublished locale
  // (localeSlugMatch/localeMatch returning false), the locale resolver never
  // runs, so LocaleService.current() can't be trusted here. Read the first
  // URL segment directly instead, same approach as Header.localeHref.
  readonly locale = computed(() => {
    const segment = /^\/([a-z]{2})(?:\/|$)/.exec(this.router.url)?.[1];
    return segment && isLocale(segment) ? segment : DEFAULT_LOCALE;
  });

  protected readonly strings = computed(() => UI_STRINGS[this.locale()]);
}
