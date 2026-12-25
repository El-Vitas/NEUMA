'use server';

import 'server-only';

import type { NotificationPageView } from '@neuma/shared';
import { z } from 'zod';
import { actionClient } from '@/lib/safe-action';
import { apiRequest } from '@/shared/lib/api-server';
import { requireAccessTokenCookie } from '@/shared/lib/auth.token.lib';
import { withAction } from '@/shared/lib/with-action.lib';
import { authenticatedRequest } from '@/shared/server/lib/authenticated-request.server';
import { INBOX_API_ROUTES, INBOX_PAGE_SIZE } from '../../constants/pages.inbox.constants';
import {
  inboxListSchema,
  inboxMarkReadSchema,
  notificationPageViewSchema,
  reviewNoticesSchema,
  reviewPendingSchema,
  unreadCountSchema,
} from '../../schemas/pages.inbox.schemas';
import type { PendingReviewsState } from '../../types/pages.inbox.types';

export const listNotificationsAction = actionClient.inputSchema(inboxListSchema).action(async ({ parsedInput }) =>
  withAction({ action: 'listNotifications' }, async (): Promise<NotificationPageView> => {
    const query = new URLSearchParams({ limit: String(INBOX_PAGE_SIZE) });
    if (parsedInput.cursor !== undefined) query.set('cursor', parsedInput.cursor);
    const response = await apiRequest<unknown>(
      INBOX_API_ROUTES.list(query.toString()),
      await requireAccessTokenCookie(),
    );
    return notificationPageViewSchema.parse(response);
  }),
);

export const countUnreadNotificationsAction = actionClient.inputSchema(z.object({})).action(async () =>
  withAction({ action: 'countUnreadNotifications' }, async (): Promise<number> => {
    const response = await apiRequest<unknown>(INBOX_API_ROUTES.unreadCount, await requireAccessTokenCookie());
    return unreadCountSchema.parse(response).count;
  }),
);

export const markNotificationReadAction = actionClient
  .inputSchema(inboxMarkReadSchema)
  .action(async ({ parsedInput }) =>
    withAction({ action: 'markNotificationRead' }, async (): Promise<void> => {
      await authenticatedRequest(INBOX_API_ROUTES.markRead(parsedInput.notificationId), 'POST', {});
    }),
  );

export const readPendingReviewsAction = actionClient.inputSchema(z.object({})).action(async () =>
  withAction({ action: 'readPendingReviews' }, async (): Promise<PendingReviewsState> => {
    const accessToken = await requireAccessTokenCookie();
    const [pending, notices] = await Promise.all([
      apiRequest<unknown>(INBOX_API_ROUTES.pendingReviews, accessToken),
      apiRequest<unknown>(INBOX_API_ROUTES.reviewNotices, accessToken),
    ]);
    return {
      areNoticesEnabled: reviewNoticesSchema.parse(notices).enabled,
      items: reviewPendingSchema.parse(pending).items,
    };
  }),
);

export const setReviewNoticesAction = actionClient.inputSchema(reviewNoticesSchema).action(async ({ parsedInput }) =>
  withAction({ action: 'setReviewNotices' }, async (): Promise<void> => {
    await authenticatedRequest(INBOX_API_ROUTES.reviewNotices, 'PUT', { enabled: parsedInput.enabled });
  }),
);

export const markEveryNotificationReadAction = actionClient.inputSchema(z.object({})).action(async () =>
  withAction({ action: 'readAllNotifications' }, async (): Promise<void> => {
    await authenticatedRequest(INBOX_API_ROUTES.markAllRead, 'POST', {});
  }),
);
