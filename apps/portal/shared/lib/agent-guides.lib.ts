import { WHITESPACE_RUN } from '@/shared/constants/text.constants';
import { foldAccentsAndCase } from '@/shared/lib/text.fold.lib';
import type { AgentGuideOption, AgentGuideSplit } from '@/shared/types/agent-guides.types';

/** A chosen guide that is no longer offered is left out, as saving does. */
export const splitAgentGuides = (
  options: readonly AgentGuideOption[],
  guideIds: readonly string[],
): AgentGuideSplit => ({
  chosen: guideIds.flatMap((guideId) => options.find((option) => option.id === guideId) ?? []),
  offered: options.filter((option) => !guideIds.includes(option.id)),
});

export const findAgentGuides = (options: readonly AgentGuideOption[], query: string): readonly AgentGuideOption[] => {
  const words = foldAccentsAndCase(query).split(WHITESPACE_RUN);
  return options.filter((option) => {
    const text = foldAccentsAndCase(`${option.title} ${option.summary}`);
    return words.every((word) => text.includes(word));
  });
};
