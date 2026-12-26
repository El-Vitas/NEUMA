import { type NextRequest, NextResponse } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { ACCESS_TOKEN_REFRESH_LEEWAY_SECONDS, COOKIE_PATH } from '@/modules/auth/constants/cookie.options.constants';
import { refreshSession } from '@/modules/auth/lib/auth.refresh.lib';
import { isAccessTokenSpent } from '@/modules/auth/lib/auth.token.expiry.lib';
import type { AuthSession } from '@/modules/auth/types/auth.types';
import { config as appConfig } from '@/shared/config';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from '@/shared/constants/auth.constants';
import { LOCALE_REQUEST_HEADER } from '@/shared/constants/locale.constants';
import { readClientIp } from '@/shared/lib/client-ip.lib';
import { ROUTES } from '@/shared/routes/constants/routes.constants';
import { routing } from './i18n/routing';

const handleLocaleRouting = createMiddleware(routing);

const nowInSeconds = (): number => Math.floor(Date.now() / 1000);

const getLocalizedPathname = (pathname: string): { locale: string; pathname: string } => {
  const locale = routing.locales.find(
    (candidate) => pathname === `/${candidate}` || pathname.startsWith(`/${candidate}/`),
  );
  if (locale === undefined) {
    return { locale: routing.defaultLocale, pathname };
  }

  const pathnameWithoutLocale = pathname.slice(locale.length + 1) || '/';
  return { locale, pathname: pathnameWithoutLocale };
};

const storeSessionOnResponse = (response: NextResponse, session: AuthSession): NextResponse => {
  const options = {
    httpOnly: true,
    path: COOKIE_PATH,
    sameSite: 'lax' as const,
    secure: appConfig.nodeEnv === 'production',
  };
  response.cookies.set(ACCESS_TOKEN_COOKIE, session.accessToken, {
    ...options,
    maxAge: session.accessTokenExpiresInSeconds,
  });
  response.cookies.set(REFRESH_TOKEN_COOKIE, session.refreshToken, {
    ...options,
    maxAge: session.refreshTokenExpiresInSeconds,
  });
  return response;
};

const redirectToLogin = (request: NextRequest, locale: string): NextResponse => {
  const loginPath = locale === routing.defaultLocale ? ROUTES.LOGIN : `/${locale}${ROUTES.LOGIN}`;
  return NextResponse.redirect(new URL(loginPath, request.url));
};

/** Renews here because routing is the last point where a new cookie can still reach the browser. */
export const proxy = async (request: NextRequest) => {
  const { locale, pathname } = getLocalizedPathname(request.nextUrl.pathname);
  // Before the routing, which copies the headers of the request into what it forwards.
  request.headers.set(LOCALE_REQUEST_HEADER, locale);
  const localeResponse = handleLocaleRouting(request);
  if (localeResponse.headers.has('location')) {
    return localeResponse;
  }

  if (pathname === ROUTES.LOGIN) {
    return localeResponse;
  }

  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  if (
    !isAccessTokenSpent({
      leewaySeconds: ACCESS_TOKEN_REFRESH_LEEWAY_SECONDS,
      nowSeconds: nowInSeconds(),
      token: accessToken,
    })
  ) {
    return localeResponse;
  }

  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  if (refreshToken === undefined) {
    return redirectToLogin(request, locale);
  }

  const outcome = await refreshSession(refreshToken, readClientIp(request.headers, appConfig.clientIpTrust));
  switch (outcome.status) {
    case 'renewed':
      return storeSessionOnResponse(localeResponse, outcome.session);
    case 'rejected':
      return redirectToLogin(request, locale);
    default:
      return localeResponse;
  }
};

/** Next reads the matcher statically and accepts only a plain string literal; any other form also matches assets. */
export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
