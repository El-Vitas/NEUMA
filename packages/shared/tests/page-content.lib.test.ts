import { describe, expect, test as it } from 'bun:test';
import {
  extractPageCollectionReferences,
  extractPageContentSegments,
  extractPageMentionIds,
  joinPageContentSegmentsForDisplay,
  joinPageContentSegmentsForSearch,
} from '../src/page-content.lib.js';
import type { PageContent } from '../src/schemas/page-content.schema.js';
import { pageContentSchema } from '../src/schemas/page-content.schema.js';

const structuredContent: PageContent = {
  content: [
    { attrs: { alt: 'Image metadata', assetId: 'asset-image' }, type: 'image' },
    {
      content: [
        {
          content: [
            {
              content: [{ content: [{ text: 'Table text', type: 'text' }], type: 'paragraph' }],
              type: 'table_cell',
            },
          ],
          type: 'table_row',
        },
      ],
      type: 'table',
    },
    {
      attrs: { summary: 'Toggle summary' },
      content: [
        {
          content: [
            {
              content: [{ content: [{ text: 'Toggle text', type: 'text' }], type: 'paragraph' }],
              type: 'list_item',
            },
          ],
          type: 'bullet_list',
        },
      ],
      type: 'toggle',
    },
    { attrs: { assetId: 'asset-file', caption: 'File metadata' }, type: 'file' },
    { attrs: { provider: 'youtube', url: 'https://www.youtube.com/watch?v=abc123' }, type: 'embed' },
  ],
  schemaVersion: 1,
  type: 'doc',
};

it('the structured content fixture is valid against the shared page-content contract', () => {
  expect(pageContentSchema.parse(structuredContent)).toBeTruthy();
});

describe('extractPageContentSegments', () => {
  it('extracts leaf text in document order', () => {
    const content: PageContent = {
      content: [
        { content: [{ text: 'Roadmap', type: 'text' }], type: 'heading', attrs: { level: 1 } },
        {
          content: [{ content: [{ content: [{ text: 'Q3', type: 'text' }], type: 'paragraph' }], type: 'list_item' }],
          type: 'bullet_list',
        },
      ],
      schemaVersion: 1,
      type: 'doc',
    };

    expect(extractPageContentSegments(content)).toEqual(['Roadmap', 'Q3']);
  });

  it('ignores asset and embed leaves while descending into nested blocks', () => {
    expect(extractPageContentSegments(structuredContent)).toEqual(['Table text', 'Toggle text']);
  });

  it('includes a mention label as a text segment, interleaved with surrounding text', () => {
    const content: PageContent = {
      content: [
        {
          content: [
            { text: 'See ', type: 'text' },
            { attrs: { label: 'Q3 Planning', pageId: 'page-1', spaceId: 'space-1' }, type: 'mention' },
            { text: ' for details', type: 'text' },
          ],
          type: 'paragraph',
        },
      ],
      schemaVersion: 1,
      type: 'doc',
    };

    expect(extractPageContentSegments(content)).toEqual(['See ', 'Q3 Planning', ' for details']);
  });

  it('includes a person label and a date, interleaved with surrounding text, in document order', () => {
    const content: PageContent = {
      content: [
        {
          content: [
            { text: 'Met ', type: 'text' },
            { attrs: { label: 'Ada Lovelace', userId: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }, type: 'person' },
            { text: ' on ', type: 'text' },
            { attrs: { at: '2026-08-15' }, type: 'date' },
          ],
          type: 'paragraph',
        },
      ],
      schemaVersion: 1,
      type: 'doc',
    };

    expect(extractPageContentSegments(content)).toEqual(['Met ', 'Ada Lovelace', ' on ', '2026-08-15']);
  });

  it('leaves out a formula, since its latex is machine writing rather than something to search by', () => {
    const content: PageContent = {
      content: [
        {
          content: [
            { text: 'Solve ', type: 'text' },
            { attrs: { latex: String.raw`\frac{1}{2}` }, type: 'formula' },
          ],
          type: 'paragraph',
        },
      ],
      schemaVersion: 1,
      type: 'doc',
    };

    expect(extractPageContentSegments(content)).toEqual(['Solve ']);
  });
});

describe('extractPageMentionIds', () => {
  it('returns an empty array for a document with no mentions', () => {
    expect(extractPageMentionIds(structuredContent)).toEqual([]);
  });

  it('finds mentions nested deep inside a list, a table and a toggle, in document order', () => {
    const content: PageContent = {
      content: [
        {
          content: [
            {
              content: [
                {
                  content: [
                    { attrs: { label: 'List target', pageId: 'page-list', spaceId: 'space-1' }, type: 'mention' },
                  ],
                  type: 'paragraph',
                },
              ],
              type: 'list_item',
            },
          ],
          type: 'bullet_list',
        },
        {
          content: [
            {
              content: [
                {
                  content: [
                    {
                      content: [
                        { attrs: { label: 'Table target', pageId: 'page-table', spaceId: 'space-1' }, type: 'mention' },
                      ],
                      type: 'paragraph',
                    },
                  ],
                  type: 'table_cell',
                },
              ],
              type: 'table_row',
            },
          ],
          type: 'table',
        },
        {
          attrs: { summary: 'Toggle summary' },
          content: [
            {
              content: [
                { attrs: { label: 'Toggle target', pageId: 'page-toggle', spaceId: 'space-1' }, type: 'mention' },
              ],
              type: 'paragraph',
            },
          ],
          type: 'toggle',
        },
      ],
      schemaVersion: 1,
      type: 'doc',
    };

    expect(extractPageMentionIds(content)).toEqual(['page-list', 'page-table', 'page-toggle']);
  });

  it('deduplicates repeated references to the same page, keeping the first occurrence order', () => {
    const content: PageContent = {
      content: [
        {
          content: [
            { attrs: { label: 'First mention', pageId: 'page-1', spaceId: 'space-1' }, type: 'mention' },
            { attrs: { label: 'Second target', pageId: 'page-2', spaceId: 'space-1' }, type: 'mention' },
            { attrs: { label: 'Repeated mention', pageId: 'page-1', spaceId: 'space-1' }, type: 'mention' },
          ],
          type: 'paragraph',
        },
      ],
      schemaVersion: 1,
      type: 'doc',
    };

    expect(extractPageMentionIds(content)).toEqual(['page-1', 'page-2']);
  });
});

describe('joinPageContentSegmentsForDisplay', () => {
  it('joins segments with a blank line', () => {
    expect(joinPageContentSegmentsForDisplay(extractPageContentSegments(structuredContent))).toBe(
      'Table text\n\nToggle text',
    );
  });
});

describe('joinPageContentSegmentsForSearch', () => {
  it('joins segments with a single space', () => {
    expect(joinPageContentSegmentsForSearch(extractPageContentSegments(structuredContent))).toBe(
      'Table text Toggle text',
    );
  });
});

describe('extractPageCollectionReferences', () => {
  const document = (nodes: unknown[]) => ({ content: nodes, schemaVersion: 1, type: 'doc' }) as never;

  it('finds a collection sitting among the blocks', () => {
    const references = extractPageCollectionReferences(
      document([
        { content: [{ text: 'Antes', type: 'text' }], type: 'paragraph' },
        { attrs: { pageId: 'page-1', spaceId: 'space-1' }, type: 'collection' },
      ]),
    );

    expect(references).toEqual([{ pageId: 'page-1', spaceId: 'space-1' }]);
  });

  it('finds a collection nested inside another block', () => {
    const references = extractPageCollectionReferences(
      document([
        {
          content: [
            { content: [{ text: 'Padre', type: 'text' }], type: 'paragraph' },
            {
              content: [{ attrs: { pageId: 'page-2', spaceId: 'space-1' }, type: 'collection' }],
              type: 'block_children',
            },
          ],
          type: 'nested_block',
        },
      ]),
    );

    expect(references).toEqual([{ pageId: 'page-2', spaceId: 'space-1' }]);
  });

  it('returns nothing when the page holds no collection', () => {
    expect(extractPageCollectionReferences(document([{ content: [], type: 'paragraph' }]))).toEqual([]);
  });
});
