import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  template: `
    <footer class="site-footer">
      <p class="site-footer__tagline">Ставки — польовий щоденник дикого урочища.</p>

      <p class="site-footer__disclaimer">
        Матеріали на цьому сайті — особисті польові спостереження однієї людини, а не наукове дослідження. Гіпотези та
        оцінки ймовірності не підтверджені лабораторним аналізом чи фаховою експертизою — це припущення для
        обговорення, а не встановлені факти.
      </p>

      <ul class="site-footer__links">
        <li>
          <a href="https://github.com/MerLodSpot/StavkyWild" target="_blank" rel="noopener noreferrer">
            Код проєкту на GitHub
            <span class="visually-hidden">(відкриється в новій вкладці)</span>
          </a>
        </li>
        <!-- TODO(контакти): додати пункт(и) зі способом зв'язку, коли будуть готові, напр.:
        <li><a href="mailto:...">Написати</a></li> -->
      </ul>
    </footer>
  `,
  styleUrl: './footer.scss',
})
export class Footer {}
