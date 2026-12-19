import { describe, expect, test as it } from 'bun:test';
import { PAGE_LIFECYCLE, PAGE_LIFECYCLE_VALUES } from '../../src/types/page.types.js';

describe('page contracts', () => {
  it('exposes the canonical lifecycle values', () => {
    expect(PAGE_LIFECYCLE_VALUES).toEqual([PAGE_LIFECYCLE.ACTIVE, PAGE_LIFECYCLE.TRASHED]);
  });
});
