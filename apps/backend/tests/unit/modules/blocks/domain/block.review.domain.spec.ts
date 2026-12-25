import { describe, expect, it } from 'bun:test';
import { planBlockTransaction } from '@/modules/blocks/domain/block.transaction.domain';
import type { BlockOperation } from '@/modules/blocks/domain/block.transaction.domain.types';
import { BlockUnderReviewError } from '@/modules/blocks/domain/block.transaction.error';
import { blockTextEngine } from '@/modules/blocks/utils/block.text.utils';
import { buildBlock, buildInput, buildPage, createParagraph, listAfter } from '../block.test-data';

const protectedPage = buildPage({ id: 'page', reviewProtectedAt: new Date('2026-01-01T00:00:00.000Z') });

const plan = (operations: readonly BlockOperation[], reviewedPageId?: string) =>
  planBlockTransaction(
    buildInput(operations, [protectedPage], reviewedPageId === undefined ? {} : { reviewedPageId }),
    blockTextEngine,
  );

const write = [createParagraph('line', 'page'), listAfter('page', 'line')];

describe('Writing on a protected page', () => {
  it('refuses new content', () => {
    expect(plan(write).getError()).toBeInstanceOf(BlockUnderReviewError);
  });

  it('takes it from the approved proposal of that page', () => {
    expect(plan(write, 'page').isOk()).toBe(true);
  });

  it('does not take it from the proposal of another page', () => {
    expect(plan(write, 'other').getError()).toBeInstanceOf(BlockUnderReviewError);
  });

  it('takes a change to how it looks', () => {
    const operations: BlockOperation[] = [
      { bag: 'format', blockId: 'page', command: 'mergeEntries', values: { icon: { kind: 'emoji', value: '🔒' } } },
    ];

    expect(plan(operations).isOk()).toBe(true);
  });

  it('refuses a change to its title', () => {
    const operations: BlockOperation[] = [
      { bag: 'properties', blockId: 'page', command: 'mergeEntries', values: { title: [{ insert: 'New' }] } },
    ];

    expect(plan(operations).getError()).toBeInstanceOf(BlockUnderReviewError);
  });

  it('refuses a change to a block inside it', () => {
    const line = buildBlock({ id: 'line', parentId: 'page' });
    const result = planBlockTransaction(
      buildInput(
        [{ bag: 'properties', blockId: 'line', command: 'mergeEntries', values: { title: [{ insert: 'New' }] } }],
        [buildPage({ ...protectedPage, children: ['line'] }), line],
      ),
      blockTextEngine,
    );

    expect(result.getError()).toBeInstanceOf(BlockUnderReviewError);
  });
});
