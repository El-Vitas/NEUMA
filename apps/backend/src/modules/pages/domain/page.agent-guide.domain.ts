import { AGENT_RULES_SCOPE, type AgentRulesScope } from '@neuma/shared';

/** Set on a page for itself only, it is in force there and nowhere under it. */
export const isScopeInForce = (scope: AgentRulesScope, wanted: AgentRulesScope, isOwnPage: boolean): boolean =>
  scope === wanted || (isOwnPage && wanted === AGENT_RULES_SCOPE.section && scope === AGENT_RULES_SCOPE.page);

export const describeAttachableGuides = (
  options: readonly { readonly id: string; readonly title: string }[],
  pageId: string,
): string => {
  const names = options.filter((option) => option.id !== pageId).map((option) => `${option.title} (${option.id})`);
  const available = names.length === 0 ? 'none yet' : names.join(', ');
  return `Attach only pages marked as guides, never the page itself. Guides available: ${available}`;
};
