'use server';

import 'server-only';

import { updateTag } from 'next/cache';
import { actionClient } from '@/lib/safe-action';
import { PAGES_CACHE_TAG } from '@/shared/constants/pages-cache.constants';
import { apiRequest } from '@/shared/lib/api-server';
import { requireAccessTokenCookie } from '@/shared/lib/auth.token.lib';
import { withAction } from '@/shared/lib/with-action.lib';
import { agentGuideOptionsSchema } from '@/shared/schemas/agent-guides.schemas';
import { authenticatedRequest } from '@/shared/server/lib/authenticated-request.server';
import { PAGE_API_ROUTES } from '../../constants/pages.constants';
import {
  pageAgentGuideResultSchema,
  pageAgentGuideSchema,
  pageAgentGuidesResultSchema,
  pageAgentGuidesSchema,
  pageLocatorSchema,
} from '../../schemas/pages.schemas';

export const listAgentGuidesAction = actionClient.inputSchema(pageLocatorSchema).action(async ({ parsedInput }) =>
  withAction({ action: 'listAgentGuides' }, async () => {
    const accessToken = await requireAccessTokenCookie();
    const guides = await apiRequest<unknown>(PAGE_API_ROUTES.agentGuideOptions(parsedInput.spaceId), accessToken);
    return agentGuideOptionsSchema.parse(guides);
  }),
);

export const setPageAgentGuideAction = actionClient.inputSchema(pageAgentGuideSchema).action(async ({ parsedInput }) =>
  withAction({ action: 'setPageAgentGuide' }, async () => {
    const page = await authenticatedRequest(
      PAGE_API_ROUTES.agentGuide(parsedInput.spaceId, parsedInput.pageId),
      'PATCH',
      { summary: parsedInput.summary.trim() === '' ? null : parsedInput.summary.trim() },
    );
    updateTag(PAGES_CACHE_TAG(parsedInput.spaceId));
    return pageAgentGuideResultSchema.parse(page);
  }),
);

export const setPageAgentGuidesAction = actionClient
  .inputSchema(pageAgentGuidesSchema)
  .action(async ({ parsedInput }) =>
    withAction({ action: 'setPageAgentGuides' }, async () => {
      const page = await authenticatedRequest(
        PAGE_API_ROUTES.agentGuides(parsedInput.spaceId, parsedInput.pageId),
        'PATCH',
        { guideIds: parsedInput.guideIds, scope: parsedInput.scope },
      );
      updateTag(PAGES_CACHE_TAG(parsedInput.spaceId));
      return pageAgentGuidesResultSchema.parse(page);
    }),
  );
