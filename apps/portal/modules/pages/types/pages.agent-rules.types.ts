import type { AgentRulesPageScope } from '@neuma/shared';

export interface PagesAgentRulesPanelState {
  readonly rules: string;
  readonly scope: AgentRulesPageScope;
  readonly setRules: (rules: string) => void;
  readonly setScope: (scope: AgentRulesPageScope) => void;
}
