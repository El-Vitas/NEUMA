import { describe, expect, test as it } from 'bun:test';
import {
  type Arbitrary,
  array,
  assert,
  constant,
  constantFrom,
  oneof,
  option,
  property,
  record,
  string,
  tuple,
  uniqueArray,
  uuid,
} from 'fast-check';
import { USER_ROLE } from '../../src/types/user-role.types.js';
import { WORKSPACE_CAPABILITY_BY_ROLE } from '../../src/types/workspace.types.js';
import {
  BLOCK_GRANT_MAX_ROLE_BY_CAPABILITY,
  BLOCK_PRINCIPAL_KIND,
  BLOCK_ROLE_CEILING_BY_CAPABILITY,
  BLOCK_ROLE_VALUES,
} from '../../src/block/block.constants.js';
import {
  canEditBlock,
  canManageBlockPermissions,
  canReadBlock,
  filterVisibleBlockIds,
  resolveBlockRole,
} from '../../src/block/block.permissions.lib.js';
import type {
  BlockAncestorPermissions,
  BlockPermissionEntry,
  BlockRole,
  BlockViewer,
  BlockWithRole,
} from '../../src/block/block.types.js';

const VIEWER_ID = 'user-viewer';
const USER_POOL = [VIEWER_ID, 'user-a', 'user-b', 'user-c'] as const;
const WORKSPACE_ROLES = Object.values(USER_ROLE);

const roleArbitrary = constantFrom(...BLOCK_ROLE_VALUES);
const viewerArbitrary: Arbitrary<BlockViewer> = record({
  userId: constant(VIEWER_ID),
  workspaceRole: constantFrom(...WORKSPACE_ROLES),
});

const userEntryArbitrary: Arbitrary<BlockPermissionEntry> = record({
  principal: record({ kind: constant(BLOCK_PRINCIPAL_KIND.user), userId: constantFrom(...USER_POOL) }),
  role: roleArbitrary,
});
const spaceEntryArbitrary: Arbitrary<BlockPermissionEntry> = record({
  principal: record({ kind: constant(BLOCK_PRINCIPAL_KIND.space) }),
  role: roleArbitrary,
});

/** At most one entry per person and one for the space, as the schema requires. */
const entriesArbitrary: Arbitrary<BlockPermissionEntry[]> = tuple(
  uniqueArray(userEntryArbitrary, { selector: (entry) => JSON.stringify(entry.principal), maxLength: 4 }),
  option(spaceEntryArbitrary),
).map(([users, space]) => (space === null ? users : [...users, space]));

const declaringAncestorArbitrary: Arbitrary<BlockAncestorPermissions> = record({
  id: string({ minLength: 1, maxLength: 8 }),
  permissions: entriesArbitrary,
});
const silentAncestorArbitrary: Arbitrary<BlockAncestorPermissions> = record({
  id: string({ minLength: 1, maxLength: 8 }),
  permissions: constant(null),
});
const anyAncestorArbitrary = oneof(declaringAncestorArbitrary, silentAncestorArbitrary);

const rank = (role: BlockRole): number => BLOCK_ROLE_VALUES.indexOf(role);
const ceilingOf = (viewer: BlockViewer): BlockRole =>
  BLOCK_ROLE_CEILING_BY_CAPABILITY[WORKSPACE_CAPABILITY_BY_ROLE[viewer.workspaceRole]];
const grantMaxOf = (viewer: BlockViewer): BlockRole =>
  BLOCK_GRANT_MAX_ROLE_BY_CAPABILITY[WORKSPACE_CAPABILITY_BY_ROLE[viewer.workspaceRole]];

const NUM_RUNS = 500;

describe('resolveBlockRole, whatever the chain', () => {
  it('is none when the viewer cannot read the space', async () => {
    await assert(
      property(viewerArbitrary, array(anyAncestorArbitrary, { maxLength: 5 }), (viewer, chain) => {
        expect(resolveBlockRole({ canReadSpace: false, chain, viewer })).toBe('none');
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('is the workspace ceiling when no block in the chain declares permissions', async () => {
    await assert(
      property(viewerArbitrary, array(silentAncestorArbitrary, { maxLength: 5 }), (viewer, chain) => {
        expect(resolveBlockRole({ canReadSpace: true, chain, viewer })).toBe(ceilingOf(viewer));
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('never gives more than the most a grant can give that person, so a client never edits', async () => {
    await assert(
      property(viewerArbitrary, array(anyAncestorArbitrary, { maxLength: 5 }), (viewer, chain) => {
        const role = resolveBlockRole({ canReadSpace: true, chain, viewer });
        const declares = chain.some((ancestor) => ancestor.permissions !== null);
        const limit = declares ? grantMaxOf(viewer) : ceilingOf(viewer);
        expect(rank(role)).toBeLessThanOrEqual(rank(limit));
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('is decided by the nearest ancestor that declares, whatever lies above it', async () => {
    await assert(
      property(
        viewerArbitrary,
        array(silentAncestorArbitrary, { maxLength: 3 }),
        declaringAncestorArbitrary,
        array(anyAncestorArbitrary, { maxLength: 4 }),
        (viewer, silentBelow, declaring, above) => {
          const alone = resolveBlockRole({ canReadSpace: true, chain: [declaring], viewer });
          const inChain = resolveBlockRole({
            canReadSpace: true,
            chain: [...silentBelow, declaring, ...above],
            viewer,
          });
          expect(inChain).toBe(alone);
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('does not change when blocks that declare nothing are put in front of the chain', async () => {
    await assert(
      property(
        viewerArbitrary,
        array(anyAncestorArbitrary, { maxLength: 4 }),
        array(silentAncestorArbitrary, { minLength: 1, maxLength: 3 }),
        (viewer, chain, silent) => {
          const before = resolveBlockRole({ canReadSpace: true, chain, viewer });
          const after = resolveBlockRole({ canReadSpace: true, chain: [...silent, ...chain], viewer });
          expect(after).toBe(before);
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('never raises a role above what the entry that applies to the viewer grants', async () => {
    await assert(
      property(viewerArbitrary, entriesArbitrary, (viewer, entries) => {
        const role = resolveBlockRole({ canReadSpace: true, chain: [{ id: 'block', permissions: entries }], viewer });
        const own = entries.find((entry) => entry.principal.kind === 'user' && entry.principal.userId === VIEWER_ID);
        const space = entries.find((entry) => entry.principal.kind === 'space');
        const applying = own ?? space;
        expect(rank(role)).toBeLessThanOrEqual(rank(applying?.role ?? 'none'));
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('prefers the entry with the viewer name to the entry for the whole space', async () => {
    await assert(
      property(viewerArbitrary, roleArbitrary, roleArbitrary, (viewer, ownRole, spaceRole) => {
        const own: BlockPermissionEntry = { principal: { kind: 'user', userId: VIEWER_ID }, role: ownRole };
        const space: BlockPermissionEntry = { principal: { kind: 'space' }, role: spaceRole };
        const withSpace = resolveBlockRole({
          canReadSpace: true,
          chain: [{ id: 'b', permissions: [space, own] }],
          viewer,
        });
        const withoutSpace = resolveBlockRole({ canReadSpace: true, chain: [{ id: 'b', permissions: [own] }], viewer });
        expect(withSpace).toBe(withoutSpace);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});

describe('what a role lets a person do', () => {
  it('keeps each ability inside the one below: managing implies editing, editing implies reading', async () => {
    await assert(
      property(roleArbitrary, (role) => {
        if (canManageBlockPermissions(role)) expect(canEditBlock(role)).toBe(true);
        if (canEditBlock(role)) expect(canReadBlock(role)).toBe(true);
      }),
    );
  });

  it('never lets a client edit or manage a block, with any permissions', async () => {
    await assert(
      property(array(anyAncestorArbitrary, { maxLength: 5 }), (chain) => {
        const role = resolveBlockRole({
          canReadSpace: true,
          chain,
          viewer: { userId: VIEWER_ID, workspaceRole: USER_ROLE.CLIENT },
        });
        expect(canEditBlock(role)).toBe(false);
        expect(canManageBlockPermissions(role)).toBe(false);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});

describe('filterVisibleBlockIds', () => {
  it('returns the readable ids in their original order and nothing else', async () => {
    const childArbitrary: Arbitrary<BlockWithRole> = record({
      id: uuid(),
      role: roleArbitrary,
    });
    await assert(
      property(uniqueArray(childArbitrary, { selector: (child) => child.id, maxLength: 12 }), (children) => {
        const visible = filterVisibleBlockIds(children);
        const expected = children.filter((child) => child.role !== 'none').map((child) => child.id);
        expect(visible).toEqual(expected);
      }),
    );
  });
});
