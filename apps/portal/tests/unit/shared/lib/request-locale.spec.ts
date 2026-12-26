import { describe, expect, it, mock } from 'bun:test';
import { LOCALE_REQUEST_HEADER } from '@/shared/constants/locale.constants';

let incomingHeaders = new Headers();

mock.module('server-only', () => ({}));
mock.module('next/headers', () => ({ headers: async () => incomingHeaders }));

const { readRequestLocale } = await import('@/shared/server/lib/request-locale.server');

describe('the locale a server action redirects in', () => {
  it('is the one the proxy read from the address', async () => {
    incomingHeaders = new Headers({ [LOCALE_REQUEST_HEADER]: 'es' });

    expect(await readRequestLocale()).toBe('es');
  });

  it('is the default one for a request the proxy did not route', async () => {
    incomingHeaders = new Headers();

    expect(await readRequestLocale()).toBe('en');
  });

  it('is the default one when the header names a language there is none of', async () => {
    incomingHeaders = new Headers({ [LOCALE_REQUEST_HEADER]: 'fr' });

    expect(await readRequestLocale()).toBe('en');
  });
});
