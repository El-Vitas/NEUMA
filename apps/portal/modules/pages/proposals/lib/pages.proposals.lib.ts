import { type PagePropertyValue, toPageExportText } from '@neuma/shared';
import type { PageContent } from '../../types/pages.types';
import { PAGE_PROPOSAL_EMPTY_VALUE } from '../constants/pages.proposals.constants';
import type {
  PageProposalView,
  ProposalVocabulary,
  ProposalVocabularySource,
  ProposalWriting,
} from '../types/pages.proposals.types';

const isInlineText = (node: unknown): boolean => typeof node === 'object' && node !== null && 'text' in node;

const describeAttributes = (node: object): string => {
  if (!('attrs' in node) || typeof node.attrs !== 'object' || node.attrs === null) return '';
  return Object.entries(node.attrs)
    .filter(([name, value]) => name !== 'id' && value !== null && value !== '')
    .map(([name, value]) => ` [${name}: ${typeof value === 'string' ? value : JSON.stringify(value)}]`)
    .join('');
};

const describeMark = (mark: unknown): string => {
  if (typeof mark !== 'object' || mark === null || !('type' in mark) || typeof mark.type !== 'string') return '';
  const attributes = 'attrs' in mark && typeof mark.attrs === 'object' && mark.attrs !== null ? mark.attrs : {};
  if ('href' in attributes && typeof attributes.href === 'string') return ` (${attributes.href})`;
  return ` [${mark.type}]${describeAttributes(mark)}`;
};

const readInlineText = (node: object, text: string): string => {
  const marks: readonly unknown[] = 'marks' in node && Array.isArray(node.marks) ? node.marks : [];
  return `${text}${marks.map(describeMark).join('')}`;
};

/**
 * A block and what it holds, one line per block inside it. Links, formatting and settings are spelled out, since
 * nobody can approve a change they cannot see.
 */
export const readNodeText = (node: unknown): string => {
  if (typeof node !== 'object' || node === null) return '';
  if ('text' in node && typeof node.text === 'string') return readInlineText(node, node.text);
  const children: readonly unknown[] = 'content' in node && Array.isArray(node.content) ? node.content : [];
  const text = children.map(readNodeText).join(children.every(isInlineText) ? '' : '\n');
  return `${text}${describeAttributes(node)}`.trim();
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

export const toProposalVocabulary = ({
  attachments,
  people,
  rows,
  schema,
}: ProposalVocabularySource): ProposalVocabulary => ({
  names: {
    files: new Map(attachments.map(({ id, originalFilename }) => [id, originalFilename])),
    people: new Map(people.map(({ id, name }) => [id, name])),
    rows: new Map(rows.map(({ id, title }) => [id, title])),
  },
  properties: schema?.properties ?? [],
});

/** A value of a property as people read it; one the page has no property for is shown as stored. */
export const formatProposalProperty = (
  vocabulary: ProposalVocabulary,
  key: string,
  value: PagePropertyValue | null,
): string => {
  const property = vocabulary.properties.find((candidate) => candidate.key === key);
  if (property === undefined || value === null) return formatProposalValue(value);
  return formatProposalValue(toPageExportText(property, value, vocabulary.names));
};
