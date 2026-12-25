import { isDeepStrictEqual } from 'node:util';
import {
  diffPageDocument,
  mergePageProposal,
  type PageContentJson,
  type PageProposalValueChange,
  pageContentSchema,
  redoPageProposal,
} from '@neuma/shared';
import { PAGE_PROPOSAL_TITLE_CONFLICT } from '../constants/page.proposal.constants';
import type { ProposalOutcome, ProposalPageText, ProposalValues } from '../types/page.proposal.types';

export const listValueChanges = (before: ProposalValues, after: ProposalValues): PageProposalValueChange[] =>
  [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter((key) => !isDeepStrictEqual(before[key] ?? null, after[key] ?? null))
    .map((key) => ({ after: after[key] ?? null, before: before[key] ?? null, key }));

/** A value is in conflict when the proposal changes it and the page changed it too, to something else. */
const isConflicting = (base: PageContentJson, proposed: PageContentJson, current: PageContentJson): boolean =>
  !isDeepStrictEqual(base, proposed) && !isDeepStrictEqual(base, current) && !isDeepStrictEqual(proposed, current);

/** The proposal written again over the page as it is now: its own changes stay as their author wrote them. */
export const redoProposalOn = (
  base: ProposalPageText,
  proposed: ProposalPageText,
  current: ProposalPageText,
): ProposalPageText => {
  const content = pageContentSchema.safeParse(redoPageProposal(base.content, proposed.content, current.content));
  const written = listValueChanges(base.values, proposed.values).map(({ after, key }) => [key, after] as const);
  return {
    content: content.success ? content.data : current.content,
    title: base.title === proposed.title ? current.title : proposed.title,
    values: { ...current.values, ...Object.fromEntries(written) },
  };
};

/** What the page would say if the proposal went in now, and everything that keeps it from going in. */
export const applyProposalOn = (
  base: ProposalPageText,
  proposed: ProposalPageText,
  current: ProposalPageText,
): ProposalOutcome => {
  const merge = mergePageProposal(base.content, proposed.content, current.content);
  const content = pageContentSchema.safeParse(merge.content);
  const changed = listValueChanges(base.values, proposed.values);
  const conflictingKeys = changed
    .filter(({ after, before, key }) => isConflicting(before, after, current.values[key] ?? null))
    .map(({ key }) => key);
  const hasTitleConflict = isConflicting(base.title, proposed.title, current.title);
  return {
    conflicts: [
      ...merge.conflicts,
      ...(content.success ? [] : diffPageDocument(base.content, proposed.content).map(({ blockId }) => blockId)),
      ...(hasTitleConflict ? [PAGE_PROPOSAL_TITLE_CONFLICT] : []),
      ...conflictingKeys,
    ],
    content: content.success ? content.data : current.content,
    title: base.title === proposed.title || hasTitleConflict ? current.title : proposed.title,
    values: Object.fromEntries(
      changed.filter(({ key }) => !conflictingKeys.includes(key)).map(({ after, key }) => [key, after]),
    ),
  };
};
