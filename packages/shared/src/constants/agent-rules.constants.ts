export const AGENT_RULES_MAX_LENGTH = 4000;

export const AGENT_RULES_SCOPE = { page: 'page', section: 'section', space: 'space' } as const;

/** A page sets only these; what covers the whole space is set on the space itself. */
export const AGENT_RULES_PAGE_SCOPE_VALUES = [AGENT_RULES_SCOPE.page, AGENT_RULES_SCOPE.section] as const;

export const AGENT_RULES_PROPERTY_KEYS = { rules: 'agentRules', scope: 'agentRulesScope' } as const;

export const AGENT_RULES_PROPERTY_KEY_VALUES = [
  AGENT_RULES_PROPERTY_KEYS.rules,
  AGENT_RULES_PROPERTY_KEYS.scope,
] as const;
