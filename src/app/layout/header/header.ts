import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { LOCALES, LOCALE_NAMES, type Locale } from '../../core/models/locale.model';
import { LocaleService } from '../../core/services/locale.service';
import { ContentService } from '../../core/services/content.service';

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
    </header>
  `,
  styleUrl: './header.scss',
})
export class Header {
  protected readonly LOCALE_NAMES = LOCALE_NAMES;

  private readonly router = inject(Router);
  private readonly localeService = inject(LocaleService);
  private readonly content = inject(ContentService);

  readonly locale = this.localeService.current;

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
