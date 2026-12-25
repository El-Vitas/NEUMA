import 'server-only';

import type { Result } from '@neuma/shared';
import { cacheLife, cacheTag } from 'next/cache';
import { AGENT_GUIDE_OPTIONS_ROUTE } from '@/shared/constants/agent-guides.constants';
import { PAGES_CACHE_TAG } from '@/shared/constants/pages-cache.constants';
import { apiRequest } from '@/shared/lib/api-server';
import { withQuery } from '@/shared/lib/with-query.lib';
import { agentGuideOptionsSchema } from '@/shared/schemas/agent-guides.schemas';
import type { AgentGuideOption } from '@/shared/types/agent-guides.types';
import { SPACE_AGENT_CONTEXT_CACHE_TAG, SPACE_API_ROUTES } from '../../constants/spaces.constants';
import { spaceAgentContextSchema } from '../../schemas/spaces.schemas';
import type { SpaceAgentContext } from '../../types/spaces.types';

export const getSpaceAgentContext = async (spaceId: string): Promise<Result<SpaceAgentContext, Error>> =>
  withQuery({ op: 'getSpaceAgentContext' }, (accessToken) => getSpaceAgentContextCached(accessToken, spaceId));

const getSpaceAgentContextCached = async (accessToken: string, spaceId: string): Promise<SpaceAgentContext> => {
  'use cache';
  cacheLife('seconds');
  cacheTag(SPACE_AGENT_CONTEXT_CACHE_TAG(spaceId));

  const response = await apiRequest<unknown>(SPACE_API_ROUTES.agentContext(spaceId), accessToken);
  return spaceAgentContextSchema.parse(response);
};

export const getSpaceAgentGuideOptions = async (spaceId: string): Promise<Result<readonly AgentGuideOption[], Error>> =>
  withQuery({ op: 'getSpaceAgentGuideOptions' }, (accessToken) => getGuideOptionsCached(accessToken, spaceId));

const getGuideOptionsCached = async (accessToken: string, spaceId: string): Promise<readonly AgentGuideOption[]> => {
  'use cache';
  cacheLife('seconds');
  cacheTag(PAGES_CACHE_TAG(spaceId));

  const response = await apiRequest<unknown>(AGENT_GUIDE_OPTIONS_ROUTE(spaceId), accessToken);
  return agentGuideOptionsSchema.parse(response);
};
