import { AGENT_GUIDE_PROPERTY_KEYS, AGENT_RULES_PROPERTY_KEYS } from '@neuma/shared';

/** Where a page block keeps what the page used to keep in its own columns. */
export const PAGE_FORMAT_KEY = { cover: 'cover', icon: 'icon' } as const;

export const PAGE_PROPERTY_KEY = {
  agentGuide: AGENT_GUIDE_PROPERTY_KEYS.marker,
  agentGuides: AGENT_GUIDE_PROPERTY_KEYS.attached,
  agentRules: AGENT_RULES_PROPERTY_KEYS.rules,
  agentRulesScope: AGENT_RULES_PROPERTY_KEYS.scope,
  title: 'title',
  values: 'values',
} as const;
