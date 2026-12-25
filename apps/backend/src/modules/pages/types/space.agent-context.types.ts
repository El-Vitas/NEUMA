import type {
  PageAccessDeniedError,
  PageAgentGuideValidationError,
  PageAgentRulesValidationError,
} from '../domain/page.error';

export type SpaceAgentContextSaveFailure =
  PageAccessDeniedError | PageAgentGuideValidationError | PageAgentRulesValidationError;

export interface SpaceAgentContext {
  readonly agentRules: null | string;
  readonly guideIds: readonly string[];
}

export interface StoredSpaceAgentContext extends SpaceAgentContext {
  readonly name: string;
}
