import { createHash } from 'node:crypto';
import { PageLifecycle } from '@neuma/db';
import { AGENT_RULES_SCOPE, type AgentRulesScope } from '@neuma/shared';
import {
  MCP_AGENT_GUIDES_REQUIRED_PREFIX,
  MCP_AGENT_RULE_SCOPE_LABELS,
  MCP_AGENT_RULES_FULL_TITLE,
  MCP_AGENT_RULES_INDEX_TITLE,
  MCP_AGENT_RULES_MORE_PREFIX,
  MCP_AGENT_RULES_REQUIRED_PREFIX,
} from '../constants/mcp.constants';
import { MCP_FETCH_RULE_LIMIT, MCP_FETCH_RULE_REVISION_LENGTH } from '../constants/mcp.limits.constants';
import { McpToolError } from '../infrastructure/errors/mcp.tool.error';
import type {
  McpAgentGuide,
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
import { buildMcpPageUrl, buildMcpSpaceUrl } from './mcp.address.lib';
import { describeMcpAgentGuide, listMcpAgentGuides, toMcpAgentGuideIndex } from './mcp.agent-guides.lib';

const readRuleRevision = (scope: AgentRulesScope, rules: string): string =>
  createHash('sha256').update(`${scope}\n${rules}`).digest('hex').slice(0, MCP_FETCH_RULE_REVISION_LENGTH);

const toMcpAgentRule = (dependencies: McpServerDependencies, ruleSet: McpPageAgentRuleSet): McpAgentRule => ({
  content: ruleSet.rules,
  id: ruleSet.sourceId,
  revision: readRuleRevision(ruleSet.scope, ruleSet.rules),
  scope: ruleSet.scope,
  title: ruleSet.title,
  url:
    ruleSet.scope === AGENT_RULES_SCOPE.space
      ? buildMcpSpaceUrl(dependencies.portalUrl, ruleSet.spaceId)
      : buildMcpPageUrl(dependencies.portalUrl, ruleSet.spaceId, ruleSet.sourceId, null),
});

export const toMcpAgentRuleIndex = (rule: McpAgentRule): McpAgentRuleIndex => ({
  id: rule.id,
  scope: rule.scope,
  title: rule.title,
});

const describeRuleScope = (scope: AgentRulesScope): string => MCP_AGENT_RULE_SCOPE_LABELS[scope];

const describeFullRule = (rule: McpAgentRule): string =>
  `### ${rule.title} (${describeRuleScope(rule.scope)}, ${rule.id}, revision ${rule.revision}) ${rule.url}\n${rule.content}`;

const isFullRule = (rule: McpFetchedAgentRule): rule is McpAgentRule => 'content' in rule;

export const formatMcpAgentRulesForFetch = (rules: readonly McpFetchedAgentRule[], moreRules: number): string => {
  if (rules.length === 0 && moreRules === 0) return '';
  const isFull = rules.length > 0 && rules.every(isFullRule);
  const header = isFull ? MCP_AGENT_RULES_FULL_TITLE : MCP_AGENT_RULES_INDEX_TITLE;
  const lines = rules.map((rule) =>
    isFullRule(rule) ? describeFullRule(rule) : `- ${rule.title} (${describeRuleScope(rule.scope)}, ${rule.id})`,
  );
  const more = moreRules > 0 ? `${String(moreRules)} ${MCP_AGENT_RULES_MORE_PREFIX}` : '';
  const body = lines.join(isFull ? '\n\n' : '\n');
  return [body === '' ? header : `${header}\n${body}`, more].filter((part) => part !== '').join('\n\n');
};

const formatMcpAgentRulesFull = (rules: readonly McpAgentRule[]): string =>
  `${MCP_AGENT_RULES_FULL_TITLE}\n${rules.map(describeFullRule).join('\n\n')}`;

const describeMissingRules = (
  rules: readonly McpAgentRule[],
  isGiven: (rule: McpAgentRuleRevision) => boolean,
): string => {
  if (rules.every(isGiven)) return '';
  const expected = JSON.stringify(rules.map(({ id, revision }) => ({ id, revision })));
  return `${MCP_AGENT_RULES_REQUIRED_PREFIX} ruleRevisions: ${expected}\n\n${formatMcpAgentRulesFull(rules)}`;
};

/** A guide is never sent here: the agent has to open it to get the revision. */
const describeMissingGuides = (guides: readonly McpAgentGuide[]): string =>
  guides.length === 0
    ? ''
    : `${MCP_AGENT_GUIDES_REQUIRED_PREFIX}\n${guides.map(toMcpAgentGuideIndex).map(describeMcpAgentGuide).join('\n')}`;

const listReachableRuleSets = async (
  dependencies: McpServerDependencies,
  call: McpCall,
  ruleSets: readonly McpPageAgentRuleSet[],
): Promise<readonly McpPageAgentRuleSet[]> => {
  const pageRuleSets = ruleSets.filter((ruleSet) => ruleSet.scope !== AGENT_RULES_SCOPE.space);
  if (pageRuleSets.length === 0) return ruleSets;
  const reachable = await dependencies.outline.listReadable(
    pageRuleSets.map((ruleSet) => ruleSet.sourceId),
    await call.readOutlineViewer(),
  );
  const reachableIds = new Set(reachable.map((rule) => rule.id));
  return ruleSets.filter((ruleSet) => ruleSet.scope === AGENT_RULES_SCOPE.space || reachableIds.has(ruleSet.sourceId));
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
  const ruleSetsBySourceId = new Map<string, McpPageAgentRuleSet>();
  for (const target of targets) {
    for (const ruleSet of await readTargetRuleSets(dependencies, call, target)) {
      if (!ruleSetsBySourceId.has(ruleSet.sourceId)) ruleSetsBySourceId.set(ruleSet.sourceId, ruleSet);
    }
  }
  const rules = [...ruleSetsBySourceId.values()]
    .map((ruleSet) => toMcpAgentRule(dependencies, ruleSet))
    .slice(0, MCP_FETCH_RULE_LIMIT);
  const guides = await listMcpAgentGuides(dependencies, call, targets);
  const given = new Set((revisions ?? []).map(({ id, revision }) => `${id}:${revision}`));
  const isGiven = ({ id, revision }: McpAgentRuleRevision): boolean => given.has(`${id}:${revision}`);
  const unreadGuides = guides.filter((guide) => !isGiven(guide));
  if (rules.every(isGiven) && unreadGuides.length === 0) return;
  throw new McpToolError(
    [describeMissingRules(rules, isGiven), describeMissingGuides(unreadGuides)]
      .filter((part) => part !== '')
      .join('\n\n'),
  );
};
