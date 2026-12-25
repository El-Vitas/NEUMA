import { describe, expect, it } from 'bun:test';
import {
  diffPageDocument,
  mergePageProposal,
  redoPageProposal,
} from '../../src/page-document/page-document.merge.lib.js';
import { type PageContent, pageContentSchema } from '../../src/schemas/page-content.schema.js';

const paragraph = (id: string, text: string) => ({
  attrs: { id },
  content: [{ text, type: 'text' }],
  type: 'paragraph',
});

const page = (...content: unknown[]): PageContent =>
  pageContentSchema.parse({ content, schemaVersion: 1, type: 'doc' });

const list = (id: string, ...items: unknown[]) => ({ attrs: { id }, content: items, type: 'bullet_list' });
const item = (id: string, text: string) => ({
  attrs: { id },
  content: [paragraph(`${id}-p`, text)],
  type: 'list_item',
});

const A = paragraph('a', 'one');
const B = paragraph('b', 'two');
const C = paragraph('c', 'three');

describe('diffPageDocument', () => {
  it('says which blocks were added, removed, changed and moved, with their before and after', () => {
    const changes = diffPageDocument(page(A, B, C), page(C, A, paragraph('b', 'TWO'), paragraph('d', 'four')));

    expect(changes.map(({ blockId, kind }) => `${kind} ${blockId}`)).toEqual(['moved c', 'changed b', 'added d']);
    expect(changes[1]).toMatchObject({ after: paragraph('b', 'TWO'), before: B });
  });

  it('reports only the outermost block of something added or removed', () => {
    const changes = diffPageDocument(page(A, list('l', item('i', 'x'))), page(A));

    expect(changes.map(({ blockId, kind }) => `${kind} ${blockId}`)).toEqual(['removed l']);
  });

  it('finds no change between equal documents', () => {
    expect(diffPageDocument(page(A, B), page(A, B))).toEqual([]);
  });
});

describe('redoPageProposal', () => {
  const base = page(A, B, C);

  it('keeps what the proposal says in a block the page changed too, and the rest of the page', () => {
    const current = page(paragraph('a', 'ONE'), paragraph('b', 'other'), C);

    expect(redoPageProposal(base, page(A, paragraph('b', 'TWO'), C), current)).toEqual(
      page(paragraph('a', 'ONE'), paragraph('b', 'TWO'), C),
    );
  });

  it('brings back a block the proposal rewrites and the page had removed', () => {
    const current = page(A, C);

    expect(redoPageProposal(base, page(A, paragraph('b', 'TWO'), C), current)).toEqual(
      page(A, paragraph('b', 'TWO'), C),
    );
  });

  it('still removes a block the proposal removes and the page changed', () => {
    const current = page(A, paragraph('b', 'other'), C);

    expect(redoPageProposal(base, page(A, C), current)).toEqual(page(A, C));
  });
});

describe('mergePageProposal', () => {
  const base = page(A, B, C);

  it('applies a proposal to an unchanged page', () => {
    const proposed = page(A, paragraph('b', 'TWO'), paragraph('d', 'four'));

    expect(mergePageProposal(base, proposed, base)).toEqual({ conflicts: [], content: proposed });
  });

  it('keeps what others changed in other blocks', () => {
    const proposed = page(A, paragraph('b', 'TWO'), C);
    const current = page(paragraph('a', 'ONE'), B, C, paragraph('e', 'five'));

    expect(mergePageProposal(base, proposed, current)).toEqual({
      conflicts: [],
      content: page(paragraph('a', 'ONE'), paragraph('b', 'TWO'), C, paragraph('e', 'five')),
    });
  });

  it('names the block both changed, and leaves it as the page has it', () => {
    const current = page(A, paragraph('b', 'other'), C);

    expect(mergePageProposal(base, page(A, paragraph('b', 'TWO'), C), current)).toEqual({
      conflicts: ['b'],
      content: current,
    });
  });

  it('takes a change the page already has as done', () => {
    const proposed = page(A, paragraph('b', 'TWO'));

    expect(mergePageProposal(base, proposed, proposed)).toEqual({ conflicts: [], content: proposed });
  });

  it('refuses to remove a block that was changed', () => {
    const current = page(A, paragraph('b', 'other'), C);

    expect(mergePageProposal(base, page(A, C), current).conflicts).toEqual(['b']);
  });

  it('refuses to change a block that is gone', () => {
    expect(mergePageProposal(base, page(A, paragraph('b', 'TWO'), C), page(A, C)).conflicts).toEqual(['b']);
  });

  it('adds inside a list and moves a block', () => {
    const before = page(A, list('l', item('i', 'x')));
    const proposed = page(list('l', item('i', 'x'), item('j', 'y')), A);

    expect(mergePageProposal(before, proposed, before)).toEqual({ conflicts: [], content: proposed });
  });

  it('keeps a block someone moved into a container the proposal removes', () => {
    const quote = (...content: unknown[]) => ({ attrs: { id: 'q' }, content, type: 'blockquote' });
    const before = page(quote(A), B);
    const current = page(quote(A, B));

    expect(mergePageProposal(before, page(B), current)).toEqual({ conflicts: ['q'], content: current });
  });
});

describe('lists, which have no id of their own', () => {
  const bare = (...items: unknown[]) => ({ content: items, type: 'bullet_list' });
  const X = item('x', 'first');
  const Y = item('y', 'second');
  const Z = item('z', 'third');
  const before = page(A, bare(X, Y));

  it('stay when the proposal does not touch them', () => {
    expect(mergePageProposal(before, before, before)).toEqual({ conflicts: [], content: before });
    expect(redoPageProposal(before, before, before)).toEqual(before);
  });

  it('take the changes, additions and removals of their items', () => {
    const proposed = page(A, bare(item('y', 'SECOND'), Z));

    expect(mergePageProposal(before, proposed, before)).toEqual({ conflicts: [], content: proposed });
    const changes = diffPageDocument(before, proposed).map(({ blockId, kind }) => `${kind} ${blockId}`);
    expect(changes).toEqual(['changed y-p', 'added z', 'removed x']);
  });

  it('keep what someone else added to them', () => {
    const current = page(A, bare(X, Y, Z));

    expect(mergePageProposal(before, page(paragraph('a', 'ONE'), bare(X, Y)), current)).toEqual({
      conflicts: [],
      content: page(paragraph('a', 'ONE'), bare(X, Y, Z)),
    });
  });

  it('go away with all their items, and split in two around a new block', () => {
    expect(mergePageProposal(before, page(A), before).content).toEqual(page(A));
    const split = page(A, bare(X), B, bare(Y));

    expect(mergePageProposal(before, split, before)).toEqual({ conflicts: [], content: split });
  });

  it('are the same list whether or not one side gave it an id', () => {
    const stamped = page(A, list('l', X, Y));

    expect(mergePageProposal(before, stamped, before).content.content).toHaveLength(2);
    expect(diffPageDocument(before, page(A, bare(X, Y)))).toEqual([]);
  });
});
