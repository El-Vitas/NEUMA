#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/01e745a958bfe2986af47739eda9fc552ec7d636ca8b6bfb12c270a34d2fec0d/contract';
import endContract from '../../snapshots/01e745a958bfe2986af47739eda9fc552ec7d636ca8b6bfb12c270a34d2fec0d/contract.json' with {
  type: 'json',
};
import type { Contract as Start } from '../../snapshots/a001f96f587b931db71f1ea77c4ac5f7f1ebe1b27aed6d72aff84244c41ab469/contract';
import startContract from '../../snapshots/a001f96f587b931db71f1ea77c4ac5f7f1ebe1b27aed6d72aff84244c41ab469/contract.json' with {
  type: 'json',
};
import { Migration, MigrationCLI, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addCheckConstraint({
        schema: 'public',
        table: 'AccessToken',
        constraint: 'AccessToken_allSpacesPermissions_elem_not_null_7c19cebc',
        expression: sql`array_position("allSpacesPermissions", NULL) IS NULL`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'AccessTokenGrant',
        constraint: 'AccessTokenGrant_permissions_elem_not_null_318e2952',
        expression: sql`array_position("permissions", NULL) IS NULL`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'AccessTokenPageGrant',
        constraint: 'AccessTokenPageGrant_permissions_elem_not_null_318e2952',
        expression: sql`array_position("permissions", NULL) IS NULL`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'AgentAction',
        constraint: 'AgentAction_blockIds_elem_not_null_f1ff1a53',
        expression: sql`array_position("blockIds", NULL) IS NULL`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Block',
        constraint: 'Block_children_elem_not_null_07427b58',
        expression: sql`array_position("children", NULL) IS NULL`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'PageSchemaView',
        constraint: 'PageSchemaView_manualOrder_elem_not_null_60de38de',
        expression: sql`array_position("manualOrder", NULL) IS NULL`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Space',
        constraint: 'Space_rootPageIds_elem_not_null_054e7529',
        expression: sql`array_position("rootPageIds", NULL) IS NULL`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
