import { createHash } from 'node:crypto';
import { PageLifecycle } from '@neuma/db';
import { pageContentSchema } from '@neuma/shared';
import { MCP_AGENT_GUIDES_INDEX_TITLE } from '../constants/mcp.constants';
import {
  MCP_FETCH_GUIDE_LIMIT,
  MCP_FETCH_GUIDE_VERSION_LENGTH,
  MCP_FETCH_RULE_REVISION_LENGTH,
} from '../constants/mcp.limits.constants';
import type {
  McpAgentGuide,
  McpAgentGuideIndex,
  McpAgentRuleTarget,
  McpCall,
  McpPage,
  McpServerDependencies,
} from '../types/mcp.types';
import { buildMcpPageUrl } from './mcp.address.lib';

/** The revision covers what the guide says, so any change asks for it to be read again. */
export const readMcpGuideRevision = (page: Pick<McpPage, 'content' | 'title'>, summary: string): string =>
  createHash('sha256')
    .update(`${page.title}\n${summary}\n${JSON.stringify(page.content.content)}`)
    .digest('hex')
    .slice(0, MCP_FETCH_RULE_REVISION_LENGTH);

const readGuide = async (
  dependencies: McpServerDependencies,
  call: McpCall,
  guideId: string,
): Promise<McpAgentGuide | null> => {
  const found = await dependencies.pagesService.getAccessible(
    guideId,
    call.workspace.id,
    call.principal.userId,
    call.principal.role,
  );
  if (found.isFail()) return null;
  const page = found.getValue();
  const summary = page.agentGuideSummary;
  if (!summary || page.lifecycle !== PageLifecycle.ACTIVE) return null;
  return {
    id: page.id,
    revision: readMcpGuideRevision({ content: pageContentSchema.parse(page.content), title: page.title }, summary),
    summary,
    title: page.title,
    url: buildMcpPageUrl(dependencies.portalUrl, page.spaceId, page.id, null),
  };
};

const readTargetGuideIds = (
  dependencies: McpServerDependencies,
  call: McpCall,
  target: McpAgentRuleTarget,
): Promise<readonly string[]> => {
  const { id: workspaceId } = call.workspace;
  const { role, userId } = call.principal;
  return 'pageId' in target
    ? dependencies.pagesService.readAgentGuideIds(target.pageId, workspaceId, userId, role)
    : dependencies.pagesService.readSpaceAgentGuideIds(target.spaceId, workspaceId, userId, role);
};

/** A guide the token cannot read is left out: nobody can be asked to read it. */
export const listMcpAgentGuides = async (
  dependencies: McpServerDependencies,
  call: McpCall,
  targets: readonly McpAgentRuleTarget[],
): Promise<readonly McpAgentGuide[]> => {
  const idLists = await Promise.all(targets.map((target) => readTargetGuideIds(dependencies, call, target)));
  const ids = [...new Set(idLists.flat())];
  if (ids.length === 0) return [];
  const reachable = await dependencies.outline.listReadable(ids, await call.readOutlineViewer());
  const reachableIds = new Set(reachable.map((guide) => guide.id));
  const guides = await Promise.all(
    ids.filter((guideId) => reachableIds.has(guideId)).map((guideId) => readGuide(dependencies, call, guideId)),
  );
  return guides.filter((guide) => guide !== null).slice(0, MCP_FETCH_GUIDE_LIMIT);
};

/** Only the start of the revision is shown, so writing still asks for the guide to be opened. */
export const toMcpAgentGuideIndex = (guide: McpAgentGuide): McpAgentGuideIndex => ({
  id: guide.id,
  summary: guide.summary,
  title: guide.title,
  url: guide.url,
  version: guide.revision.slice(0, MCP_FETCH_GUIDE_VERSION_LENGTH),
});

export const describeMcpAgentGuide = (guide: McpAgentGuideIndex): string =>
  `- ${guide.title} (version ${guide.version}, ${guide.id}): ${guide.summary} ${guide.url}`;

export const formatMcpAgentGuidesForFetch = (guides: readonly McpAgentGuideIndex[]): string =>
  guides.length === 0 ? '' : `${MCP_AGENT_GUIDES_INDEX_TITLE}\n${guides.map(describeMcpAgentGuide).join('\n')}`;
