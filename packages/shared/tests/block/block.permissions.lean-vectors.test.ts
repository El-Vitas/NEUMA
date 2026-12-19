import { describe, expect, test as it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { BLOCK_ROLE_VALUES } from '../../src/block/block.constants.js';
import { resolveBlockRole } from '../../src/block/block.permissions.lib.js';
import { blockPermissionsSchema } from '../../src/block/block.schemas.js';
import { USER_ROLE_VALUES } from '../../src/types/user-role.types.js';

/*
  `block.permissions.lean-vectors.json` is written by the Lean model in formal/block-permissions
  (`lake exe vectors`): every small case with the role the model gives. Regenerate it when the model changes.
*/

const vectorSchema = z.array(
  z.object({
    canReadSpace: z.boolean(),
    chain: z.array(z.object({ id: z.string(), permissions: blockPermissionsSchema })),
    role: z.enum(BLOCK_ROLE_VALUES),
    workspaceRole: z.enum(USER_ROLE_VALUES),
  }),
);

const vectors = vectorSchema.parse(
  JSON.parse(readFileSync(new URL('./block.permissions.lean-vectors.json', import.meta.url), 'utf8')),
);

describe('resolveBlockRole against the Lean model', () => {
  it('has the cases to compare', () => {
    expect(vectors.length).toBeGreaterThan(500);
  });

  it('gives, for every case, the role the model proves', () => {
    const mismatches = vectors.filter(
      ({ canReadSpace, chain, role, workspaceRole }) =>
        resolveBlockRole({ canReadSpace, chain, viewer: { userId: 'user-1', workspaceRole } }) !== role,
    );
    expect(mismatches).toEqual([]);
  });
});
