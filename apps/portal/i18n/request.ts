import { notFound } from 'next/navigation';
import { locale as readRootLocale } from 'next/root-params';
import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import { routing } from './routing';

const requestConfig = getRequestConfig(async ({ locale: named }) => {
  const locale = named ?? (await readRootLocale());
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});

// biome-ignore lint/style/noDefaultExport: next-intl loads the request configuration as the module default
export default requestConfig;
