import { DatabasePropertyType } from '@neuma/db';
import type {
  McpFetchedBlock as FetchedBlock,
  McpFetchedPage as FetchedPage,
  McpFetchedProperty as FetchedProperty,
  McpFetchOutput,
} from '../types/mcp.types';
import { formatMcpPageState } from './mcp.page-state.lib';

const describePath = (page: FetchedPage): string => [...page.path.map((step) => step.title), page.title].join(' › ');

/** A collection says it has rows, not "pages under it": that read as a board with columns instead of tasks. */
export const describeMcpOutlinePage = (page: {
  readonly hasChildren: boolean;
  readonly id: string;
  readonly isCollection: boolean;
  readonly title: string;
  readonly url: string;
}): string => {
  const kind = page.isCollection ? 'collection' : 'page';
  const holds = page.isCollection ? 'has rows' : 'has pages under it';
  const state = page.hasChildren ? `, ${holds}` : '';
  return `- ${page.title} (${kind} ${page.id}${state}) ${page.url}`;
};

const describeChildren = (page: FetchedPage): string => {
  if (page.children === undefined || page.children.length === 0) return '';
  const more =
    page.moreChildren === undefined
      ? ''
      : `\n…and ${String(page.moreChildren)} more: list_pages with parentPageId ${page.id} goes through all of them.`;
  return `Pages under this one:\n${page.children.map(describeMcpOutlinePage).join('\n')}${more}`;
};

const describeBacklinks = (page: FetchedPage): string => {
  if (page.backlinks === undefined || page.backlinks.length === 0) return '';
  const lines = page.backlinks.map((link) => `- ${link.title} ${link.url}`);
  return `Linked from:\n${lines.join('\n')}`;
};

const describePropertyValue = (property: FetchedProperty): string => {
  if (property.people !== undefined && property.people.length > 0)
    return property.people.map((person) => `${person.name} (${person.id})`).join(', ');
  if (property.value === null) return '(empty)';
  return Array.isArray(property.value) ? property.value.join(', ') : String(property.value);
};

/** Omits the title, which is already the row's name. */
export const describeMcpRowPropertiesInOneLine = (properties: readonly FetchedProperty[]): string =>
  properties
    .filter((property) => property.type !== DatabasePropertyType.TITLE)
    .map((property) => `${property.label}: ${describePropertyValue(property)}`)
    .join(' · ');

const describeProperties = (page: FetchedPage): string => {
  if (page.properties === undefined || page.properties.length === 0) return '';
  const lines = page.properties.map(
    (property) => `- ${property.label} (${property.key}, ${property.type}): ${describePropertyValue(property)}`,
  );
  return `Properties:\n${lines.join('\n')}`;
};

const describeRules = (page: FetchedPage): string => {
  if (page.rules === undefined || page.rules.length === 0) return '';
  const rules = page.rules.map(
    (rule) =>
      `### ${rule.title} (${rule.scope === 'space' ? 'whole space' : 'this page and its subpages'}, ${rule.id}, revision ${rule.revision}) ${rule.url}\n${rule.content}`,
  );
  return `Agent rules for this page (follow them while working here):\n${rules.join('\n\n')}`;
};

const describeComments = (page: FetchedPage): string => {
  if (page.comments === undefined || page.comments.length === 0) return '';
  const lines = page.comments.map(
    (comment) =>
      `- Comment ${comment.id} in discussion ${comment.discussionId} by ${comment.author} on block ${comment.blockId} (${comment.createdAt}): ${comment.body}`,
  );
  return `Comments of the open discussions (answer one with reply_to_discussion):\n${lines.join('\n')}`;
};

const describeNextPart = (page: FetchedPage): string =>
  page.nextCursor === undefined ? '' : `The page goes on: fetch it again with cursor ${page.nextCursor}.`;

const writePage = (page: FetchedPage): readonly string[] => [
  `# ${page.title}`,
  `Page ${page.id} · ${describePath(page)}\n${page.url}`,
  page.state === undefined ? '' : formatMcpPageState(page.state),
  describeRules(page),
  describeProperties(page),
  page.markdown ?? '',
  describeNextPart(page),
  describeComments(page),
  describeChildren(page),
  describeBacklinks(page),
];

const writeBlock = (block: FetchedBlock, page: FetchedPage): readonly string[] => [
  `Block ${block.id} (${block.type}) in ${[describePath(page), ...block.section].join(' › ')}\n${block.url}`,
  describeRules(page),
  block.markdown,
  `The whole page: ${page.url} (page ${page.id})`,
];

/** A note, when present, comes first because it changes how to read the rest. */
export const formatMcpFetchText = (output: McpFetchOutput): string =>
  [output.note ?? '', ...(output.block === undefined ? writePage(output.page) : writeBlock(output.block, output.page))]
    .filter((part) => part !== '')
    .join('\n\n');
