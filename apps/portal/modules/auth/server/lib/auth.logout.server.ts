'use server';

import 'server-only';
import { ROUTES } from '@/shared/routes/constants/routes.constants';
import { readRequestLocale } from '@/shared/server/lib/request-locale.server';
import { redirect } from '../../../../i18n/navigation';
import { logoutUser, requireAuth } from './auth.server';
import { clearSessionCookies } from './cookie.helpers.server';

export const logout = async (): Promise<void> => {
  await requireAuth();

  await Promise.all([logoutUser(), clearSessionCookies()]);
  redirect({ href: ROUTES.LOGIN, locale: await readRequestLocale() });
};
