'use server';

import 'server-only';

import { updateTag } from 'next/cache';
import { actionClient } from '@/lib/safe-action';
import { apiServer } from '@/shared/lib/api-server';
import { withAction } from '@/shared/lib/with-action.lib';
import { SPACE_AGENT_CONTEXT_CACHE_TAG, SPACE_API_ROUTES } from '../../constants/spaces.constants';
import { saveSpaceAgentContextSchema, spaceAgentContextSchema } from '../../schemas/spaces.schemas';

export const saveSpaceAgentContextAction = actionClient
  .inputSchema(saveSpaceAgentContextSchema)
  .action(async ({ parsedInput }) =>
    withAction({ action: 'saveSpaceAgentContext' }, async () => {
      const saved = await apiServer.put<unknown>(SPACE_API_ROUTES.agentContext(parsedInput.spaceId), {
        agentRules: parsedInput.agentRules === '' ? null : parsedInput.agentRules,
        guideIds: parsedInput.guideIds,
      });
      updateTag(SPACE_AGENT_CONTEXT_CACHE_TAG(parsedInput.spaceId));
      return spaceAgentContextSchema.parse(saved);
    }),
  );
