export const AGENT_GUIDE_SUMMARY_MAX_LENGTH = 100;

/** Every attached guide costs a line on each fetch, so a page holds only a few. */
export const AGENT_GUIDE_ATTACHMENT_MAX = 8;

export const AGENT_GUIDE_PROPERTY_KEYS = {
  attached: 'agentGuides',
  marker: 'agentGuide',
} as const;

export const AGENT_GUIDE_PROPERTY_KEY_VALUES = [
  AGENT_GUIDE_PROPERTY_KEYS.marker,
  AGENT_GUIDE_PROPERTY_KEYS.attached,
] as const;
