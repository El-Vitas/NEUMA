import type { AgentRulesScope } from '@neuma/shared';

export interface PagesAgentRulesPanelState {
  readonly rules: string;
  readonly scope: AgentRulesScope;
  readonly setRules: (rules: string) => void;
  readonly setScope: (scope: AgentRulesScope) => void;
}
