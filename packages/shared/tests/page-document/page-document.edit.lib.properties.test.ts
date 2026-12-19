import { describe, expect, test as it } from 'bun:test';
import { assert, type Arbitrary, array, constantFrom, nat, property, tuple, uniqueArray } from 'fast-check';
import {
  insertPageBlocks,
  movePageBlocks,
  removePageBlocks,
  replacePageBlock,
} from '../../src/page-document/page-document.edit.lib.js';
import { type PageContent, pageContentSchema } from '../../src/schemas/page-content.schema.js';

const NUM_RUNS = 300;
const ID_ALPHABET = 'abcdefghijklmnop'.split('');

const paragraph = (id: string, text: string) => ({
  attrs: { id },
  content: [{ text, type: 'text' }],
  type: 'paragraph',
});
const page = (blocks: readonly unknown[]): PageContent =>
  pageContentSchema.parse({ content: blocks, schemaVersion: 1, type: 'doc' });
const idsOf = (content: PageContent): string[] =>
  content.content.map((node) => (node as { attrs: { id: string } }).attrs.id);

const idArbitrary: Arbitrary<string> = array(constantFrom(...ID_ALPHABET), { minLength: 3, maxLength: 5 }).map(
  (letters) => letters.join(''),
);
const idsArbitrary = (minLength: number, maxLength: number): Arbitrary<string[]> =>
  uniqueArray(idArbitrary, { maxLength, minLength });

/** A page of paragraphs and a second list of ids that none of them uses. */
const pageWithFreshIdsArbitrary: Arbitrary<{ content: PageContent; fresh: string[]; present: string[] }> = tuple(
  idsArbitrary(1, 8),
  idsArbitrary(1, 4),
).map(([present, others]) => ({
  content: page(present.map((id) => paragraph(id, `texto ${id}`))),
  fresh: others.filter((id) => !present.includes(id)).map((id) => `n-${id}`),
  present,
}));

const subsetOf = (ids: readonly string[], mask: readonly number[]): string[] =>
  ids.filter((_, index) => (mask[index % Math.max(mask.length, 1)] ?? 0) % 2 === 0);

describe('inserting and removing blocks', () => {
  it('removes exactly what was inserted, leaving the page as it was', async () => {
    await assert(
      property(pageWithFreshIdsArbitrary, constantFrom('start', 'end'), ({ content, fresh }, edge) => {
        const incoming = fresh.map((id) => paragraph(id, `nuevo ${id}`));
        const inserted = insertPageBlocks(content, { at: edge }, incoming).getValue();
        const removed = removePageBlocks(inserted, fresh).getValue();
        expect(removed).toEqual(content);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('loses no block when inserting, and puts the new ones at the edge asked for', async () => {
    await assert(
      property(pageWithFreshIdsArbitrary, constantFrom('start', 'end'), ({ content, fresh, present }, edge) => {
        const incoming = fresh.map((id) => paragraph(id, 'x'));
        const result = idsOf(insertPageBlocks(content, { at: edge }, incoming).getValue());
        expect(result).toEqual(edge === 'start' ? [...fresh, ...present] : [...present, ...fresh]);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('refuses a block whose id the page already uses and leaves the page untouched', async () => {
    await assert(
      property(pageWithFreshIdsArbitrary, nat(7), ({ content, present }, pick) => {
        const taken = present[pick % present.length] ?? '';
        const before = structuredClone(content);
        const result = insertPageBlocks(content, { at: 'end' }, [paragraph(taken, 'dup')]);
        expect(result.isFail()).toBe(true);
        expect(content).toEqual(before);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});

describe('removing blocks', () => {
  it('keeps the rest in their original order', async () => {
    await assert(
      property(
        pageWithFreshIdsArbitrary,
        array(nat(3), { minLength: 1, maxLength: 4 }),
        ({ content, present }, mask) => {
          const leaving = subsetOf(present, mask);
          const kept = present.filter((id) => !leaving.includes(id));
          const result = removePageBlocks(content, leaving).getValue();
          if (kept.length === 0) expect(result.content).toEqual([{ content: [], type: 'paragraph' }]);
          else expect(idsOf(result)).toEqual(kept);
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('is all or nothing: one id that is not on the page fails the whole call', async () => {
    await assert(
      property(pageWithFreshIdsArbitrary, ({ content, present }) => {
        const before = structuredClone(content);
        const result = removePageBlocks(content, [...present, 'ghost-block']);
        expect(result.isFail()).toBe(true);
        expect(content).toEqual(before);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});

describe('moving blocks', () => {
  it('keeps every block exactly once, whatever moves and wherever it lands', async () => {
    await assert(
      property(
        pageWithFreshIdsArbitrary,
        array(nat(3), { minLength: 1, maxLength: 4 }),
        nat(7),
        constantFrom('before', 'after', 'start', 'end'),
        ({ content, present }, mask, targetPick, where) => {
          const moving = subsetOf(present, mask);
          const staying = present.filter((id) => !moving.includes(id));
          const target = staying.at(targetPick % Math.max(staying.length, 1));
          const place =
            where === 'before' || where === 'after'
              ? target === undefined
                ? { at: 'end' as const }
                : { [where]: target }
              : { at: where };
          const moved = movePageBlocks(content, moving, place as Parameters<typeof movePageBlocks>[2]);
          expect(moved.isOk()).toBe(true);
          expect([...idsOf(moved.getValue())].sort()).toEqual([...present].sort());
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });
});

describe('replacing a block', () => {
  it('keeps its id and the number of blocks, and touches no other block', async () => {
    await assert(
      property(pageWithFreshIdsArbitrary, nat(7), ({ content, present }, pick) => {
        const target = present[pick % present.length] ?? '';
        const result = replacePageBlock(content, target, paragraph('other', 'cambiado')).getValue();
        expect(idsOf(result)).toEqual(present);
        const untouched = result.content.filter((node) => (node as { attrs: { id: string } }).attrs.id !== target);
        expect(untouched).toEqual(
          content.content.filter((node) => (node as { attrs: { id: string } }).attrs.id !== target),
        );
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
