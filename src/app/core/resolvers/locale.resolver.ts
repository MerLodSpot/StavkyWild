import { inject } from '@angular/core';
import type { ResolveFn } from '@angular/router';
import type { Locale } from '../models/locale.model';
import { LocaleService } from '../services/locale.service';

/**
 * Attached to every `/:lang…` route. `localeMatch`/`localeSlugMatch` already
 * validated the `lang` segment before this runs, so the cast is safe.
 * Recording the active locale here — once, per navigation — means page
 * components don't each need to do it themselves.
 */
export const localeResolver: ResolveFn<Locale> = (route) => {
  const lang = route.paramMap.get('lang') as Locale;
  inject(LocaleService).setLocale(lang);
  return lang;
};
