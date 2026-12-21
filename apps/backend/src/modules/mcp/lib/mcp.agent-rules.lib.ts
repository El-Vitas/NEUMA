import { createHash } from 'node:crypto';
import { PageLifecycle } from '@neuma/db';
import type { AgentRulesScope } from '@neuma/shared';
import { MCP_FETCH_RULE_REVISION_LENGTH } from '../constants/mcp.limits.constants';
import type {
  McpAgentRule,
  McpAgentRuleAcknowledgement,
  McpCall,
  McpPageAgentRuleSet,
  McpServerDependencies,
} from '../types/mcp.types';
import { buildMcpPageUrl } from './mcp.address.lib';

const readRuleRevision = (scope: AgentRulesScope, rules: string): string =>
  createHash('sha256').update(`${scope}\n${rules}`).digest('hex').slice(0, MCP_FETCH_RULE_REVISION_LENGTH);

const toMcpAgentRule = (
  dependencies: McpServerDependencies,
  spaceId: string,
  ruleSet: McpPageAgentRuleSet,
): McpAgentRule => ({
  content: ruleSet.rules,
  id: ruleSet.pageId,
  revision: readRuleRevision(ruleSet.scope, ruleSet.rules),
  scope: ruleSet.scope,
  title: ruleSet.title,
  url: buildMcpPageUrl(dependencies.portalUrl, spaceId, ruleSet.pageId, null),
});

export const listMcpAgentRules = async (
  dependencies: McpServerDependencies,
  call: McpCall,
  page: { readonly id: string; readonly lifecycle: PageLifecycle; readonly spaceId: string },
  acknowledgedRules: readonly McpAgentRuleAcknowledgement[] = [],
): Promise<McpAgentRule[]> => {
  if (page.lifecycle !== PageLifecycle.ACTIVE) return [];
  const ruleSets = await dependencies.pagesService.readAgentRules(
    page.id,
    call.workspace.id,
    call.principal.userId,
    call.principal.role,
  );
  if (ruleSets.length === 0) return [];
  const reachable = await dependencies.outline.listReadable(
    ruleSets.map((ruleSet) => ruleSet.pageId),
    await call.readOutlineViewer(),
  );
  const reachableIds = new Set(reachable.map((rule) => rule.id));
  const acknowledgedRevisionById = new Map(
    acknowledgedRules.map((acknowledged) => [acknowledged.id, acknowledged.revision]),
  );
  return ruleSets
    .filter((ruleSet) => reachableIds.has(ruleSet.pageId))
    .map((ruleSet) => toMcpAgentRule(dependencies, page.spaceId, ruleSet))
    .filter((rule) => acknowledgedRevisionById.get(rule.id) !== rule.revision);
};
