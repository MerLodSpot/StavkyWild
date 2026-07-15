import { Component, computed, inject } from '@angular/core';
import { APP_VERSION } from '../../core/content/generated/version';
import { LAST_UPDATED } from '../../core/config/site';
import { UI_STRINGS } from '../../core/i18n/ui-strings';
import { LocaleService } from '../../core/services/locale.service';

@Component({
  selector: 'app-footer',
  template: `
    <footer class="site-footer">
      <p class="site-footer__tagline">{{ strings().footerTagline }}</p>

      <p class="site-footer__disclaimer">{{ strings().footerDisclaimer }}</p>

      <ul class="site-footer__links">
        <li>
          <a href="https://github.com/MerLodSpot/StavkyWild" target="_blank" rel="noopener noreferrer">
            {{ strings().footerGithubLinkText }}
            <span class="visually-hidden">{{ strings().opensInNewTab }}</span>
          </a>
        </li>
        <!-- TODO(контакти): додати пункт(и) зі способом зв'язку, коли будуть готові, напр.:
        <li><a href="mailto:...">Написати</a></li> -->
      </ul>

      <p class="site-footer__meta">
        <span>{{ strings().footerVersion(version) }}</span>
        <span aria-hidden="true">·</span>
        <span>{{ strings().footerLastUpdated(lastUpdated) }}</span>
      </p>
    </footer>
  `,
  styleUrl: './footer.scss',
})
export class Footer {
  private readonly localeService = inject(LocaleService);
  protected readonly strings = computed(() => UI_STRINGS[this.localeService.current()]);

  protected readonly version = APP_VERSION;
  protected readonly lastUpdated = LAST_UPDATED;
}
