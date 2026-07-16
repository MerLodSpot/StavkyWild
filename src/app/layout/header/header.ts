import { Component, computed, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { LOCALES, LOCALE_NAMES, type Locale } from '../../core/models/locale.model';
import { UI_STRINGS } from '../../core/i18n/ui-strings';
import { LocaleService } from '../../core/services/locale.service';
import { ContentService } from '../../core/services/content.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  host: {
    '(document:keydown.escape)': 'onEscape()',
    '(document:click)': 'onDocumentClick($event)',
  },
  template: `
    <header class="site-header">
      <a class="site-header__brand" [routerLink]="['/', locale()]" routerLinkActive="is-active" [routerLinkActiveOptions]="{ exact: true }">
        {{ strings().siteName }}
      </a>

      <button
        #menuToggle
        type="button"
        class="site-header__menu-toggle"
        (click)="toggleMenu()"
        aria-controls="site-header-panel"
        [attr.aria-expanded]="menuOpen()"
        [attr.aria-label]="strings().menuToggleAriaLabel(menuOpen())"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          @if (menuOpen()) {
            <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
          } @else {
            <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
          }
        </svg>
        <span class="site-header__menu-toggle-text">{{ strings().menuToggleLabel }}</span>
      </button>

      <div class="site-header__panel" id="site-header-panel" [class.is-open]="menuOpen()">
        <nav class="site-header__nav" [attr.aria-label]="strings().mainNavAriaLabel">
          <ul>
            @for (page of navPages(); track page.slug) {
              <li>
                <a [routerLink]="['/', locale(), page.slug]" routerLinkActive="is-active" (click)="closeMenu()">{{ page.title }}</a>
              </li>
            }
            <li>
              <a [routerLink]="['/', locale(), 'gallery']" routerLinkActive="is-active" (click)="closeMenu()">{{
                strings().galleryNavLabel
              }}</a>
            </li>
          </ul>
        </nav>

        @if (availableLocales().length > 1) {
          <ul class="site-header__locales" [attr.aria-label]="strings().localeSwitcherAriaLabel">
            @for (l of availableLocales(); track l) {
              <li>
                <a [routerLink]="localeHref(l)" [lang]="l" [attr.aria-current]="l === locale() ? 'true' : null" (click)="closeMenu()">
                  {{ LOCALE_NAMES[l] }}
                </a>
              </li>
            }
          </ul>
        }
      </div>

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
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  protected readonly theme = inject(ThemeService);

  private readonly menuToggle = viewChild<ElementRef<HTMLButtonElement>>('menuToggle');

  readonly locale = this.localeService.current;

  protected readonly strings = computed(() => UI_STRINGS[this.locale()]);

  protected readonly themeModeText = computed(() => this.strings().themeModeText[this.theme.mode()]);

  protected readonly themeLabel = computed(() => this.strings().themeToggleAriaLabel(this.theme.mode()));

  readonly navPages = computed(() => this.content.pagesFor(this.locale()).filter((p) => p.slug !== 'overview'));

  readonly availableLocales = computed(() => LOCALES.filter((l) => this.content.pagesFor(l).length > 0));

  protected readonly menuOpen = signal(false);

  private readonly navigationEnd = toSignal(
    this.router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd)),
    { initialValue: null },
  );

  constructor() {
    // Close the mobile nav panel whenever a route change completes, so it
    // doesn't stay open (covering the new page) after tapping a link.
    effect(() => {
      this.navigationEnd();
      this.menuOpen.set(false);
    });
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected onEscape(): void {
    if (!this.menuOpen()) return;
    this.menuOpen.set(false);
    this.menuToggle()?.nativeElement.focus();
  }

  protected onDocumentClick(event: Event): void {
    if (!this.menuOpen()) return;
    if (!this.elementRef.nativeElement.contains(event.target as Node)) {
      this.menuOpen.set(false);
    }
  }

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
