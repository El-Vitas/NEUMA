import type { PageContent } from '../../types/pages.types';
import { PAGE_PROPOSAL_EMPTY_VALUE } from '../constants/pages.proposals.constants';
import type { PageProposalView, ProposalWriting } from '../types/pages.proposals.types';

const isInlineText = (node: unknown): boolean => typeof node === 'object' && node !== null && 'text' in node;

/** The words of a block and of what it holds, one line per block inside it. */
export const readNodeText = (node: unknown): string => {
  if (typeof node !== 'object' || node === null) return '';
  if ('text' in node && typeof node.text === 'string') return node.text;
  if (!('content' in node) || !Array.isArray(node.content)) return '';
  const children: readonly unknown[] = node.content;
  return children.map(readNodeText).join(children.every(isInlineText) ? '' : '\n');
};

/** A draft being changed starts as it was saved; a new one, as the page is. */
export const toProposalWriting = (
  proposal: PageProposalView | null,
  page: { readonly content: PageContent; readonly title: string },
): ProposalWriting => ({
  content: proposal?.draft?.content ?? page.content,
  label: proposal?.label ?? '',
  reason: proposal?.reason ?? '',
  title: proposal?.draft?.title ?? page.title,
  trashes: proposal?.trashes ?? false,
});

export const formatProposalValue = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return PAGE_PROPOSAL_EMPTY_VALUE;
  return typeof value === 'string' ? value : JSON.stringify(value);
};
