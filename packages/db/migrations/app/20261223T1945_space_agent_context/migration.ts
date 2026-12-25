#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/01e745a958bfe2986af47739eda9fc552ec7d636ca8b6bfb12c270a34d2fec0d/contract';
import startContract from '../../snapshots/01e745a958bfe2986af47739eda9fc552ec7d636ca8b6bfb12c270a34d2fec0d/contract.json' with {
  type: 'json',
};
import type { Contract as End } from '../../snapshots/80c217621fce78f32391bf844545f372e0102b2227a0a812ec73207007a3c49e/contract';
import endContract from '../../snapshots/80c217621fce78f32391bf844545f372e0102b2227a0a812ec73207007a3c49e/contract.json' with {
  type: 'json',
};
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Space',
        column: col('agentGuideIds', 'text[]', {
          notNull: true,
          default: lit([]),
          codecRef: { codecId: 'pg/text@1', many: true },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Space',
        column: col('agentRules', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Space',
        constraint: 'Space_agentGuideIds_elem_not_null_02b09c94',
        expression: sql`array_position("agentGuideIds", NULL) IS NULL`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
