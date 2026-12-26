import 'server-only';
import { headers } from 'next/headers';
import { hasLocale } from 'next-intl';
import { routing } from '@/i18n/routing';
import { LOCALE_REQUEST_HEADER } from '@/shared/constants/locale.constants';

/** For redirects, which also run inside server actions, where next-intl cannot read the address. */
export const readRequestLocale = async (): Promise<string> => {
  const requested = (await headers()).get(LOCALE_REQUEST_HEADER);
  return hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
};
