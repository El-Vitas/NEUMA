export interface AgentGuideOption {
  readonly id: string;
  readonly summary: string;
  readonly title: string;
}

export interface AgentGuideChoice {
  /** Null when it is in the trash, is no longer a guide, or this person cannot open it. */
  readonly guide: AgentGuideOption | null;
  readonly id: string;
}

export interface AgentGuideSplit {
  readonly chosen: readonly AgentGuideChoice[];
  readonly offered: readonly AgentGuideOption[];
}
