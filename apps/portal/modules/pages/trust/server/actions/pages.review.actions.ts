'use server';

import 'server-only';

import { updateTag } from 'next/cache';
import { actionClient } from '@/lib/safe-action';
import { PAGES_CACHE_TAG } from '@/shared/constants/pages-cache.constants';
import { apiRequest } from '@/shared/lib/api-server';
import { requireAccessTokenCookie } from '@/shared/lib/auth.token.lib';
import { withAction } from '@/shared/lib/with-action.lib';
import { authenticatedRequest } from '@/shared/server/lib/authenticated-request.server';
import { PAGE_API_ROUTES } from '../../../constants/pages.constants';
import { pageSummarySchema } from '../../../schemas/pages.schemas';
import {
  pageApprovalSchema,
  pageApproversSchema,
  pageReviewHistorySchema,
  pageReviewReadSchema,
  pageReviewSchema,
} from '../../schemas/pages.review.schemas';
import type { PageReviewState } from '../../types/pages.verification.types';

/** The seal can change with any answer, so the page is read again along with its review. */
const readState = async (spaceId: string, pageId: string, review: unknown): Promise<PageReviewState> => {
  const accessToken = await requireAccessTokenCookie();
  const page = pageSummarySchema.parse(await apiRequest<unknown>(PAGE_API_ROUTES.item(spaceId, pageId), accessToken));
  const parsed = pageReviewSchema.parse(review);
  // The backend keeps the record for these two, and refuses anybody else.
  const history =
    parsed.canManage || parsed.canDecide
      ? pageReviewHistorySchema.parse(await apiRequest<unknown>(PAGE_API_ROUTES.reviewHistory(pageId), accessToken))
          .events
      : [];
  return {
    history,
    review: parsed,
    verification: {
      verificationExpiresAt: page.verificationExpiresAt ?? null,
      verifiedAt: page.verifiedAt ?? null,
      verifiedBy: page.verifiedBy ?? null,
    },
  };
};

export const readPageReviewAction = actionClient.inputSchema(pageReviewReadSchema).action(async ({ parsedInput }) =>
  withAction({ action: 'readPageReview' }, async (): Promise<PageReviewState> => {
    const accessToken = await requireAccessTokenCookie();
    const review = await apiRequest<unknown>(PAGE_API_ROUTES.review(parsedInput.pageId), accessToken);
    return readState(parsedInput.spaceId, parsedInput.pageId, review);
  }),
);

export const setPageApproversAction = actionClient.inputSchema(pageApproversSchema).action(async ({ parsedInput }) =>
  withAction({ action: 'setPageApprovers' }, async (): Promise<PageReviewState> => {
    const review = await authenticatedRequest(PAGE_API_ROUTES.reviewApprovers(parsedInput.pageId), 'PUT', {
      approverIds: parsedInput.approverIds,
    });
    updateTag(PAGES_CACHE_TAG(parsedInput.spaceId));
    return readState(parsedInput.spaceId, parsedInput.pageId, review);
  }),
);

export const decidePageApprovalAction = actionClient.inputSchema(pageApprovalSchema).action(async ({ parsedInput }) =>
  withAction({ action: 'decidePageApproval' }, async (): Promise<PageReviewState> => {
    const review = await authenticatedRequest(PAGE_API_ROUTES.reviewDecision(parsedInput.pageId), 'POST', {
      accepted: parsedInput.accepted,
      revision: parsedInput.revision,
    });
    updateTag(PAGES_CACHE_TAG(parsedInput.spaceId));
    return readState(parsedInput.spaceId, parsedInput.pageId, review);
  }),
);
