import type { AGENT_RULES_PAGE_SCOPE_VALUES, AGENT_RULES_SCOPE } from '../constants/agent-rules.constants.js';

export type AgentRulesScope = (typeof AGENT_RULES_SCOPE)[keyof typeof AGENT_RULES_SCOPE];

export type AgentRulesPageScope = (typeof AGENT_RULES_PAGE_SCOPE_VALUES)[number];

export interface PageAgentRules {
  readonly scope: AgentRulesScope;
  readonly text: string;
}
