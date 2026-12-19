import { describe, expect, test as it } from 'bun:test';
import { SPACE_VISIBILITY, SPACE_VISIBILITY_VALUES } from '../../src/types/space.types.js';

describe('space contracts', () => {
  it('exposes the canonical visibility values', () => {
    expect(SPACE_VISIBILITY_VALUES).toEqual([
      SPACE_VISIBILITY.PUBLIC_INTERNAL,
      SPACE_VISIBILITY.RESTRICTED,
      SPACE_VISIBILITY.PRIVATE,
    ]);
  });
});
