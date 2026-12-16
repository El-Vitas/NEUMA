#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/58b9071ccf6d64e662218f604d1507ba6b313490251fe6e877c78bd4196b915b/contract';
import endContract from '../../snapshots/58b9071ccf6d64e662218f604d1507ba6b313490251fe6e877c78bd4196b915b/contract.json' with {
  type: 'json',
};
import type { Contract as Start } from '../../snapshots/640d71ad4c94498b81caf8f83fd5b5bc690e6e4ee53dac3e507649227a5ccdfb/contract';
import startContract from '../../snapshots/640d71ad4c94498b81caf8f83fd5b5bc690e6e4ee53dac3e507649227a5ccdfb/contract.json' with {
  type: 'json',
};
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('tokenVersion', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
