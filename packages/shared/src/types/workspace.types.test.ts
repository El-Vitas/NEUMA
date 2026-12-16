import { describe, expect, test as it } from 'bun:test';
import { USER_ROLE } from './user-role.types.js';
import { WORKSPACE_CAPABILITY_BY_ROLE } from './workspace.types.js';

describe('workspace contracts', () => {
  it('maps every persisted role to its canonical capability', () => {
    expect(WORKSPACE_CAPABILITY_BY_ROLE).toEqual({
      [USER_ROLE.ADMIN]: 'admin',
      [USER_ROLE.WORKER]: 'editor',
      [USER_ROLE.CLIENT]: 'viewer',
    });
  });
});
