import type { AgentGuideOption, AgentGuideSplit } from '@/shared/types/agent-guides.types';

const fold = (text: string): string =>
  text
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** A chosen guide that is no longer offered is left out, as saving does. */
export const splitAgentGuides = (
  options: readonly AgentGuideOption[],
  guideIds: readonly string[],
): AgentGuideSplit => ({
  chosen: guideIds.flatMap((guideId) => options.find((option) => option.id === guideId) ?? []),
  offered: options.filter((option) => !guideIds.includes(option.id)),
});

export const findAgentGuides = (options: readonly AgentGuideOption[], query: string): readonly AgentGuideOption[] => {
  const words = fold(query).split(/\s+/);
  return options.filter((option) => {
    const text = fold(`${option.title} ${option.summary}`);
    return words.every((word) => text.includes(word));
  });
};
