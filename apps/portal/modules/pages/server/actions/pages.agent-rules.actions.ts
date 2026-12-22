'use server';

import 'server-only';

import { updateTag } from 'next/cache';
import { actionClient } from '@/lib/safe-action';
import { PAGES_CACHE_TAG } from '@/shared/constants/pages-cache.constants';
import { withAction } from '@/shared/lib/with-action.lib';
import { authenticatedRequest } from '@/shared/server/lib/authenticated-request.server';
import { PAGE_API_ROUTES } from '../../constants/pages.constants';
import { pageAgentRulesResultSchema, pageAgentRulesSchema } from '../../schemas/pages.schemas';

export const setPageAgentRulesAction = actionClient.inputSchema(pageAgentRulesSchema).action(async ({ parsedInput }) =>
  withAction({ action: 'setPageAgentRules' }, async () => {
    const rules = parsedInput.agentRules.trim();
    const page = await authenticatedRequest(
      PAGE_API_ROUTES.agentRules(parsedInput.spaceId, parsedInput.pageId),
      'PATCH',
      rules.length === 0
        ? { agentRules: null, agentRulesScope: null }
        : {
            agentRules: rules,
            ...(parsedInput.agentRulesScope === undefined ? {} : { agentRulesScope: parsedInput.agentRulesScope }),
          },
    );
    updateTag(PAGES_CACHE_TAG(parsedInput.spaceId));
    return pageAgentRulesResultSchema.parse(page);
  }),
);
