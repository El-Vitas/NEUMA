import { describe, expect, test as it } from 'bun:test';
import {
  maximumPageContentNodes,
  PAGE_CONTENT_SCHEMA_VERSION,
  pageContentSchema,
} from '../../src/schemas/page-content.schema.js';

const NODES_PER_PARAGRAPH = 2;

const paragraph = (textCount = 1) => ({
  content: Array.from({ length: textCount }, () => ({ text: 'word', type: 'text' })),
  type: 'paragraph',
});

// An odd count is reached by giving one paragraph a second text.
const documentOfNodes = (nodeCount: number) => {
  const paragraphs = Math.floor(nodeCount / NODES_PER_PARAGRAPH);
  const spareTexts = nodeCount % NODES_PER_PARAGRAPH;
  return {
    content: Array.from({ length: paragraphs }, (_, index) => paragraph(index === 0 ? 1 + spareTexts : 1)),
    schemaVersion: PAGE_CONTENT_SCHEMA_VERSION,
    type: 'doc',
  };
};

const listOfNodes = (itemCount: number) => ({
  content: [
    {
      content: Array.from({ length: itemCount }, () => ({ content: [paragraph(1)], type: 'list_item' })),
      type: 'bullet_list',
    },
  ],
  schemaVersion: PAGE_CONTENT_SCHEMA_VERSION,
  type: 'doc',
});

describe('page node limit', () => {
  it('accepts a page holding exactly the limit, counting every node once', () => {
    expect(pageContentSchema.safeParse(documentOfNodes(maximumPageContentNodes)).success).toBe(true);
  });

  it('counts nested nodes once', () => {
    const nodesPerItem = 3;
    const largestList = Math.floor((maximumPageContentNodes - 1) / nodesPerItem);

    expect(pageContentSchema.safeParse(listOfNodes(largestList)).success).toBe(true);
  });

  it('holds a long documentation page', () => {
    expect(maximumPageContentNodes).toBeGreaterThanOrEqual(4000);
  });

  it('says how many nodes the page has and how many it may have', () => {
    const tooMany = maximumPageContentNodes + 1;
    const result = pageContentSchema.safeParse(documentOfNodes(tooMany));

    expect(result.error?.issues.map((issue) => issue.message)).toContain(
      `Page content has ${String(tooMany)} nodes and the limit is ${String(maximumPageContentNodes)}`,
    );
  });
});
