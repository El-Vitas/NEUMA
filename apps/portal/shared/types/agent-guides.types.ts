export interface AgentGuideOption {
  readonly id: string;
  readonly summary: string;
  readonly title: string;
}

export interface AgentGuideSplit {
  readonly chosen: readonly AgentGuideOption[];
  readonly offered: readonly AgentGuideOption[];
}
