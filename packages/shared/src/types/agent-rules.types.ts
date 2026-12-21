import type { AGENT_RULES_SCOPE_VALUES } from '../constants/agent-rules.constants.js';

export type AgentRulesScope = (typeof AGENT_RULES_SCOPE_VALUES)[number];

export interface PageAgentRules {
  readonly scope: AgentRulesScope;
  readonly text: string;
}
