import { describe, expect, test as it } from 'bun:test';
import { maximumPageContentNodes } from '@neuma/shared';
import {
  BLOCK_SUBTREE_MAX_BLOCKS,
  BLOCK_SYNC_MAX_ROWS,
  BLOCK_TREE_MAX_DEPTH,
} from '../../../../src/modules/blocks/constants/blocks.constants';

describe('page size limits', () => {
  // The live editor counts the page itself, and every node can be a block.
  it('never accepts a page the live editor would open as read-only', () => {
    expect(maximumPageContentNodes + 1).toBeLessThanOrEqual(BLOCK_SUBTREE_MAX_BLOCKS);
  });

  it('hands out the largest page together with the blocks above it', () => {
    expect(BLOCK_SUBTREE_MAX_BLOCKS + BLOCK_TREE_MAX_DEPTH).toBeLessThanOrEqual(BLOCK_SYNC_MAX_ROWS);
  });
});
