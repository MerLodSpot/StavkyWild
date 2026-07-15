import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { LOCALES, LOCALE_NAMES, type Locale } from '../../core/models/locale.model';
import { LocaleService } from '../../core/services/locale.service';
import { ContentService } from '../../core/services/content.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="site-header">
      <a class="site-header__brand" [routerLink]="['/', locale()]" routerLinkActive="is-active" [routerLinkActiveOptions]="{ exact: true }">
        Ставки
      </a>

      <nav class="site-header__nav" aria-label="Основна навігація">
        <ul>
          @for (page of navPages(); track page.slug) {
            <li>
              <a [routerLink]="['/', locale(), page.slug]" routerLinkActive="is-active">{{ page.title }}</a>
            </li>
          }
          <li>
            <a [routerLink]="['/', locale(), 'gallery']" routerLinkActive="is-active">Галерея</a>
          </li>
        </ul>
      </nav>

      @if (availableLocales().length > 1) {
        <ul class="site-header__locales" aria-label="Вибір мови">
          @for (l of availableLocales(); track l) {
            <li>
              <a [routerLink]="localeHref(l)" [lang]="l" [attr.aria-current]="l === locale() ? 'true' : null">
                {{ LOCALE_NAMES[l] }}
              </a>
            </li>
          }
        </ul>
      }

      <button
        type="button"
        class="site-header__theme-toggle"
        (click)="theme.cycle()"
        [attr.aria-label]="themeLabel()"
        [attr.title]="themeLabel()"
      >
        @switch (theme.mode()) {
          @case ('light') {
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="1.6" />
              <path
                d="M12 2.5v2.4M12 19.1v2.4M21.5 12h-2.4M4.9 12H2.5M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7M18.4 18.4l-1.7-1.7M7.3 7.3 5.6 5.6"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linecap="round"
              />
            </svg>
          }
          @case ('dark') {
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M20.4 14.7A8.5 8.5 0 1 1 9.3 3.6a7 7 0 0 0 11.1 11.1z"
                fill="none"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linejoin="round"
              />
            </svg>
          }
          @default {
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6" />
              <path d="M12 3.5a8.5 8.5 0 0 0 0 17V3.5z" fill="currentColor" />
            </svg>
          }
        }
        <span class="site-header__theme-toggle-text">{{ themeModeText() }}</span>
      </button>
    </header>
  `,
  styleUrl: './header.scss',
})
export class Header {
  protected readonly LOCALE_NAMES = LOCALE_NAMES;

  private readonly router = inject(Router);
  private readonly localeService = inject(LocaleService);
  private readonly content = inject(ContentService);
  protected readonly theme = inject(ThemeService);

  readonly locale = this.localeService.current;

  private static readonly THEME_MODE_TEXT: Record<string, string> = {
    auto: 'Авто',
    light: 'Світла',
    dark: 'Темна',
  };

  protected readonly themeModeText = computed(() => Header.THEME_MODE_TEXT[this.theme.mode()]);

  protected readonly themeLabel = computed(() => {
    const next: Record<string, string> = { auto: 'світлу', light: 'темну', dark: 'авто (за системою)' };
    return `Тема оформлення: ${this.themeModeText().toLowerCase()}. Натисніть, щоб увімкнути ${next[this.theme.mode()]}`;
  });

  readonly navPages = computed(() => this.content.pagesFor(this.locale()).filter((p) => p.slug !== 'overview'));

  readonly availableLocales = computed(() => LOCALES.filter((l) => this.content.pagesFor(l).length > 0));

  private readonly navigationEnd = toSignal(
    this.router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd)),
    { initialValue: null },
  );

  protected localeHref(locale: Locale): string {
    this.navigationEnd(); // recompute on every navigation, current slug lives in router.url
    const slug = /^\/[a-z]{2}\/([^/?#]+)/.exec(this.router.url)?.[1];
    // Gallery isn't in pageMeta (it's not markdown content) but exists
    // unconditionally for every locale that has any content at all.
    if (slug === 'gallery') return `/${locale}/gallery`;
    const hasSlug = slug !== undefined && this.content.pageMeta(locale, slug) !== undefined;
    return hasSlug ? `/${locale}/${slug}` : `/${locale}`;
  }
}
