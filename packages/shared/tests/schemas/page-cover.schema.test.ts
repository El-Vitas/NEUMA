import { describe, expect, test as it } from 'bun:test';
import { pageCoverValueSchema } from '../../src/schemas/page-cover.schema.js';

describe('pageCoverValueSchema', () => {
  it('accepts a well-formed cover', () => {
    expect(
      pageCoverValueSchema.safeParse({ assetId: '019ff3f9-2bc6-7373-9f81-f4469fa28a36', position: 40 }).success,
    ).toBe(true);
  });

  it('accepts the boundary positions', () => {
    expect(
      pageCoverValueSchema.safeParse({ assetId: '019ff3f9-2bc6-7373-9f81-f4469fa28a36', position: 0 }).success,
    ).toBe(true);
    expect(
      pageCoverValueSchema.safeParse({ assetId: '019ff3f9-2bc6-7373-9f81-f4469fa28a36', position: 100 }).success,
    ).toBe(true);
  });

  it('rejects a position below the allowed range, given an otherwise valid assetId', () => {
    expect(
      pageCoverValueSchema.safeParse({ assetId: '019ff3f9-2bc6-7373-9f81-f4469fa28a36', position: -1 }).success,
    ).toBe(false);
  });

  it('rejects a position above the allowed range, given an otherwise valid assetId', () => {
    expect(
      pageCoverValueSchema.safeParse({ assetId: '019ff3f9-2bc6-7373-9f81-f4469fa28a36', position: 101 }).success,
    ).toBe(false);
  });

  it('rejects a cover with a non-uuid assetId', () => {
    expect(pageCoverValueSchema.safeParse({ assetId: 'not-a-uuid', position: 50 }).success).toBe(false);
  });
});
