export const AGENT_RULES_MAX_LENGTH = 4000;

/** Whole-space rules repeat as an index on every fetch, so one space holds only a bounded number. */
export const AGENT_RULES_SPACE_MAX = 32;

export const AGENT_RULES_SCOPE = { section: 'section', space: 'space' } as const;

export const AGENT_RULES_SCOPE_VALUES = [AGENT_RULES_SCOPE.section, AGENT_RULES_SCOPE.space] as const;

export const AGENT_RULES_PROPERTY_KEYS = { rules: 'agentRules', scope: 'agentRulesScope' } as const;

export const AGENT_RULES_PROPERTY_KEY_VALUES = [
  AGENT_RULES_PROPERTY_KEYS.rules,
  AGENT_RULES_PROPERTY_KEYS.scope,
] as const;
