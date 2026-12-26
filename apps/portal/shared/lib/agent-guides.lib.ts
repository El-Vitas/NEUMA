import { WHITESPACE_RUN } from '@/shared/constants/text.constants';
import { foldAccentsAndCase } from '@/shared/lib/text.fold.lib';
import type { AgentGuideOption, AgentGuideSplit } from '@/shared/types/agent-guides.types';

/** A chosen guide that is no longer available stays, because saving keeps it and it counts toward the limit. */
export const splitAgentGuides = (
  options: readonly AgentGuideOption[],
  guideIds: readonly string[],
): AgentGuideSplit => ({
  chosen: guideIds.map((guideId) => ({
    guide: options.find((option) => option.id === guideId) ?? null,
    id: guideId,
  })),
  offered: options.filter((option) => !guideIds.includes(option.id)),
});

export const findAgentGuides = (options: readonly AgentGuideOption[], query: string): readonly AgentGuideOption[] => {
  const words = foldAccentsAndCase(query).split(WHITESPACE_RUN);
  return options.filter((option) => {
    const text = foldAccentsAndCase(`${option.title} ${option.summary}`);
    return words.every((word) => text.includes(word));
  });
};
