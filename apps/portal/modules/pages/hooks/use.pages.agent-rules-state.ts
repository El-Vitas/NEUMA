'use client';

import { AGENT_RULES_SCOPE, type AgentRulesPageScope } from '@neuma/shared';
import { useState } from 'react';
import type { PagesAgentRulesPanelState } from '../types/pages.agent-rules.types';

export const usePagesAgentRulesPanelState = (
  initialRules?: null | string,
  initialScope?: AgentRulesPageScope | null,
): PagesAgentRulesPanelState => {
  const [rules, setRules] = useState(initialRules ?? '');
  const [scope, setScope] = useState<AgentRulesPageScope>(initialScope ?? AGENT_RULES_SCOPE.section);
  const [knownServerRules, setKnownServerRules] = useState(initialRules ?? '');
  const [knownServerScope, setKnownServerScope] = useState(initialScope ?? AGENT_RULES_SCOPE.section);
  const serverRules = initialRules ?? '';
  const serverScope = initialScope ?? AGENT_RULES_SCOPE.section;
  if (serverRules !== knownServerRules) {
    setKnownServerRules(serverRules);
    setRules(serverRules);
  }
  if (serverScope !== knownServerScope) {
    setKnownServerScope(serverScope);
    setScope(serverScope);
  }
  return { rules, scope, setRules, setScope };
};
