import { createHash } from 'node:crypto';
import { PageLifecycle } from '@neuma/db';
import type { AgentRulesScope } from '@neuma/shared';
import {
  MCP_AGENT_RULES_FULL_TITLE,
  MCP_AGENT_RULES_INDEX_TITLE,
  MCP_AGENT_RULES_MORE_PREFIX,
  MCP_AGENT_RULES_REQUIRED_PREFIX,
} from '../constants/mcp.constants';
import { MCP_FETCH_RULE_LIMIT, MCP_FETCH_RULE_REVISION_LENGTH } from '../constants/mcp.limits.constants';
import { McpToolError } from '../infrastructure/errors/mcp.tool.error';
import type {
  McpAgentRule,
  McpAgentRuleIndex,
  McpAgentRuleListing,
  McpAgentRuleRevision,
  McpAgentRuleTarget,
  McpCall,
  McpFetchedAgentRule,
  McpPageAgentRuleSet,
  McpServerDependencies,
} from '../types/mcp.types';
import { buildMcpPageUrl } from './mcp.address.lib';

const readRuleRevision = (scope: AgentRulesScope, rules: string): string =>
  createHash('sha256').update(`${scope}\n${rules}`).digest('hex').slice(0, MCP_FETCH_RULE_REVISION_LENGTH);

const toMcpAgentRule = (dependencies: McpServerDependencies, ruleSet: McpPageAgentRuleSet): McpAgentRule => ({
  content: ruleSet.rules,
  id: ruleSet.pageId,
  revision: readRuleRevision(ruleSet.scope, ruleSet.rules),
  scope: ruleSet.scope,
  title: ruleSet.title,
  url: buildMcpPageUrl(dependencies.portalUrl, ruleSet.spaceId, ruleSet.pageId, null),
});

export const toMcpAgentRuleIndex = (rule: McpAgentRule): McpAgentRuleIndex => ({
  id: rule.id,
  revision: rule.revision,
  scope: rule.scope,
});

const describeRuleScope = (scope: AgentRulesScope): string =>
  scope === 'space' ? 'whole space' : 'this page and its subpages';

const describeFullRule = (rule: McpAgentRule): string =>
  `### ${rule.title} (${describeRuleScope(rule.scope)}, ${rule.id}, revision ${rule.revision}) ${rule.url}\n${rule.content}`;

const isFullRule = (rule: McpFetchedAgentRule): rule is McpAgentRule => 'content' in rule;

export const formatMcpAgentRulesForFetch = (rules: readonly McpFetchedAgentRule[], moreRules: number): string => {
  if (rules.length === 0 && moreRules === 0) return '';
  const isFull = rules.length > 0 && rules.every(isFullRule);
  const header = isFull ? MCP_AGENT_RULES_FULL_TITLE : MCP_AGENT_RULES_INDEX_TITLE;
  const lines = rules.map((rule) =>
    isFullRule(rule)
      ? describeFullRule(rule)
      : `- ${rule.id} (${describeRuleScope(rule.scope)}, revision ${rule.revision})`,
  );
  const more = moreRules > 0 ? `${String(moreRules)} ${MCP_AGENT_RULES_MORE_PREFIX}` : '';
  const body = lines.join(isFull ? '\n\n' : '\n');
  return [body === '' ? header : `${header}\n${body}`, more].filter((part) => part !== '').join('\n\n');
};

const formatMcpAgentRulesFull = (rules: readonly McpAgentRule[]): string =>
  `${MCP_AGENT_RULES_FULL_TITLE}\n${rules.map(describeFullRule).join('\n\n')}`;

const listReachableRuleSets = async (
  dependencies: McpServerDependencies,
  call: McpCall,
  ruleSets: readonly McpPageAgentRuleSet[],
): Promise<readonly McpPageAgentRuleSet[]> => {
  if (ruleSets.length === 0) return [];
  const reachable = await dependencies.outline.listReadable(
    ruleSets.map((ruleSet) => ruleSet.pageId),
    await call.readOutlineViewer(),
  );
  const reachableIds = new Set(reachable.map((rule) => rule.id));
  return ruleSets.filter((ruleSet) => reachableIds.has(ruleSet.pageId));
};

const readPageRuleSets = async (
  dependencies: McpServerDependencies,
  call: McpCall,
  pageId: string,
): Promise<readonly McpPageAgentRuleSet[]> =>
  listReachableRuleSets(
    dependencies,
    call,
    await dependencies.pagesService.readAgentRules(
      pageId,
      call.workspace.id,
      call.principal.userId,
      call.principal.role,
    ),
  );

const readSpaceRuleSets = async (
  dependencies: McpServerDependencies,
  call: McpCall,
  spaceId: string,
): Promise<readonly McpPageAgentRuleSet[]> =>
  listReachableRuleSets(
    dependencies,
    call,
    await dependencies.pagesService.readSpaceAgentRules(
      spaceId,
      call.workspace.id,
      call.principal.userId,
      call.principal.role,
    ),
  );

const listMcpAgentRuleSets = async (
  dependencies: McpServerDependencies,
  call: McpCall,
  page: { readonly id: string; readonly lifecycle: PageLifecycle; readonly spaceId: string },
): Promise<readonly McpPageAgentRuleSet[]> => {
  if (page.lifecycle !== PageLifecycle.ACTIVE) return [];
  return readPageRuleSets(dependencies, call, page.id);
};

export const listMcpAgentRules = async (
  dependencies: McpServerDependencies,
  call: McpCall,
  page: { readonly id: string; readonly lifecycle: PageLifecycle; readonly spaceId: string },
): Promise<McpAgentRuleListing> => {
  const rules = (await listMcpAgentRuleSets(dependencies, call, page)).map((ruleSet) =>
    toMcpAgentRule(dependencies, ruleSet),
  );
  return {
    moreRules: Math.max(0, rules.length - MCP_FETCH_RULE_LIMIT),
    rules: rules.slice(0, MCP_FETCH_RULE_LIMIT),
  };
};

const readTargetRuleSets = (
  dependencies: McpServerDependencies,
  call: McpCall,
  target: McpAgentRuleTarget,
): Promise<readonly McpPageAgentRuleSet[]> =>
  'pageId' in target
    ? readPageRuleSets(dependencies, call, target.pageId)
    : readSpaceRuleSets(dependencies, call, target.spaceId);

export const requireMcpAgentRuleRevisions = async (
  dependencies: McpServerDependencies,
  call: McpCall,
  targets: readonly McpAgentRuleTarget[],
  revisions: readonly McpAgentRuleRevision[] | undefined,
): Promise<void> => {
  const ruleSetsByPageId = new Map<string, McpPageAgentRuleSet>();
  for (const target of targets) {
    for (const ruleSet of await readTargetRuleSets(dependencies, call, target)) {
      if (!ruleSetsByPageId.has(ruleSet.pageId)) ruleSetsByPageId.set(ruleSet.pageId, ruleSet);
    }
  }
  if (ruleSetsByPageId.size === 0) return;
  const rules = [...ruleSetsByPageId.values()]
    .map((ruleSet) => toMcpAgentRule(dependencies, ruleSet))
    .slice(0, MCP_FETCH_RULE_LIMIT);
  const givenRevisionById = new Map((revisions ?? []).map((revision) => [revision.id, revision.revision]));
  if (rules.every((rule) => givenRevisionById.get(rule.id) === rule.revision)) return;
  const expected = JSON.stringify(rules.map(({ id, revision }) => ({ id, revision })));
  throw new McpToolError(
    `${MCP_AGENT_RULES_REQUIRED_PREFIX} ruleRevisions: ${expected}\n\n${formatMcpAgentRulesFull(rules)}`,
  );
};
