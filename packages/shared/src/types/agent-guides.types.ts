import type { AgentRulesScope } from './agent-rules.types.js';

export interface PageAgentGuideAttachment {
  readonly guideIds: readonly string[];
  readonly scope: AgentRulesScope;
}
