'use server';

import 'server-only';

import { updateTag } from 'next/cache';
import { actionClient } from '@/lib/safe-action';
import { PAGES_CACHE_TAG } from '@/shared/constants/pages-cache.constants';
import { apiRequest, apiServer } from '@/shared/lib/api-server';
import { requireAccessTokenCookie } from '@/shared/lib/auth.token.lib';
import { withAction } from '@/shared/lib/with-action.lib';
import { authenticatedRequest } from '@/shared/server/lib/authenticated-request.server';
import { PAGE_API_ROUTES } from '../../../constants/pages.constants';
import { PAGE_TRASH_CACHE_TAG } from '../../../trash/constants/pages.trash.constants';
import {
  pageProposalApplySchema,
  pageProposalDecisionSchema,
  pageProposalListSchema,
  pageProposalLocatorSchema,
  pageProposalRemarkSchema,
  pageProposalSaveSchema,
  pageProposalSchema,
  pageProposalTargetSchema,
} from '../../schemas/pages.proposals.schemas';
import type { PageProposalSummaryView, PageProposalView } from '../../types/pages.proposals.types';

export const listPageProposalsAction = actionClient
  .inputSchema(pageProposalLocatorSchema)
  .action(async ({ parsedInput }) =>
    withAction({ action: 'listPageProposals' }, async (): Promise<PageProposalSummaryView[]> => {
      const accessToken = await requireAccessTokenCookie();
      return pageProposalListSchema.parse(
        await apiRequest<unknown>(PAGE_API_ROUTES.proposals(parsedInput.pageId), accessToken),
      );
    }),
  );

export const readPageProposalAction = actionClient
  .inputSchema(pageProposalTargetSchema)
  .action(async ({ parsedInput }) =>
    withAction({ action: 'readPageProposal' }, async (): Promise<PageProposalView> => {
      const accessToken = await requireAccessTokenCookie();
      const route = PAGE_API_ROUTES.proposal(parsedInput.pageId, parsedInput.proposalId);
      return pageProposalSchema.parse(await apiRequest<unknown>(route, accessToken));
    }),
  );

export const decidePageProposalAction = actionClient
  .inputSchema(pageProposalDecisionSchema)
  .action(async ({ parsedInput }) =>
    withAction({ action: 'decidePageProposal' }, async (): Promise<PageProposalView> => {
      const route = `${PAGE_API_ROUTES.proposal(parsedInput.pageId, parsedInput.proposalId)}/decision`;
      const answered = await authenticatedRequest(route, 'POST', {
        comment: parsedInput.comment,
        decision: parsedInput.decision,
        revision: parsedInput.revision,
      });
      return pageProposalSchema.parse(answered);
    }),
  );

export const remarkPageProposalAction = actionClient
  .inputSchema(pageProposalRemarkSchema)
  .action(async ({ parsedInput }) =>
    withAction({ action: 'remarkPageProposal' }, async (): Promise<PageProposalView> => {
      const route = `${PAGE_API_ROUTES.proposal(parsedInput.pageId, parsedInput.proposalId)}/comments`;
      return pageProposalSchema.parse(await authenticatedRequest(route, 'POST', { body: parsedInput.body }));
    }),
  );

export const sendPageProposalAction = actionClient
  .inputSchema(pageProposalTargetSchema)
  .action(async ({ parsedInput }) =>
    withAction({ action: 'sendPageProposal' }, async (): Promise<PageProposalView> => {
      const route = `${PAGE_API_ROUTES.proposal(parsedInput.pageId, parsedInput.proposalId)}/send`;
      return pageProposalSchema.parse(await authenticatedRequest(route, 'POST', {}));
    }),
  );

export const rebasePageProposalAction = actionClient
  .inputSchema(pageProposalTargetSchema)
  .action(async ({ parsedInput }) =>
    withAction({ action: 'rebasePageProposal' }, async (): Promise<PageProposalView> => {
      const route = `${PAGE_API_ROUTES.proposal(parsedInput.pageId, parsedInput.proposalId)}/rebase`;
      return pageProposalSchema.parse(await authenticatedRequest(route, 'POST', {}));
    }),
  );

export const applyPageProposalAction = actionClient
  .inputSchema(pageProposalApplySchema)
  .action(async ({ parsedInput }) =>
    withAction({ action: 'applyPageProposal' }, async (): Promise<PageProposalView> => {
      const route = `${PAGE_API_ROUTES.proposal(parsedInput.pageId, parsedInput.proposalId)}/apply`;
      const applied = pageProposalSchema.parse(
        await authenticatedRequest(route, 'POST', { revision: parsedInput.revision }),
      );
      updateTag(PAGES_CACHE_TAG(parsedInput.spaceId));
      if (applied.trashes) updateTag(PAGE_TRASH_CACHE_TAG);
      return applied;
    }),
  );

export const savePageProposalAction = actionClient.inputSchema(pageProposalSaveSchema).action(async ({ parsedInput }) =>
  withAction({ action: 'savePageProposal' }, async (): Promise<PageProposalView> => {
    const { content, label, pageId, proposalId, reason, shouldSend, title, trashes } = parsedInput;
    const route =
      proposalId === null ? PAGE_API_ROUTES.proposals(pageId) : PAGE_API_ROUTES.proposal(pageId, proposalId);
    const method = proposalId === null ? 'POST' : 'PATCH';
    const saved = pageProposalSchema.parse(
      await authenticatedRequest(route, method, { content, label, reason, title, trashes }),
    );
    if (!shouldSend) return saved;
    const sendRoute = `${PAGE_API_ROUTES.proposal(pageId, saved.id)}/send`;
    return pageProposalSchema.parse(await authenticatedRequest(sendRoute, 'POST', {}));
  }),
);

export const discardPageProposalAction = actionClient
  .inputSchema(pageProposalTargetSchema)
  .action(async ({ parsedInput }) =>
    withAction({ action: 'discardPageProposal' }, async (): Promise<null> => {
      await apiServer.del(PAGE_API_ROUTES.proposal(parsedInput.pageId, parsedInput.proposalId));
      return null;
    }),
  );
