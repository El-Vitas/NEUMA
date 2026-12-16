#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/58b9071ccf6d64e662218f604d1507ba6b313490251fe6e877c78bd4196b915b/contract';
import startContract from '../../snapshots/58b9071ccf6d64e662218f604d1507ba6b313490251fe6e877c78bd4196b915b/contract.json' with {
  type: 'json',
};
import type { Contract as End } from '../../snapshots/15ac11abd39a36ee1797eb690d85fc976c2b5a45387b3a313985b1bbd07216f6/contract';
import endContract from '../../snapshots/15ac11abd39a36ee1797eb690d85fc976c2b5a45387b3a313985b1bbd07216f6/contract.json' with {
  type: 'json',
};
import { Migration, MigrationCLI, col, fn, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'PagePurge',
        columns: [
          col('cancelledAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-date@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('pageId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('purgeAfter', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('purgedAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-date@1' } }),
          col('requestedAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('requestedById', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('spaceId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('workspaceId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'PagePurge_pkey' })],
      }),
      this.addColumn({
        schema: 'public',
        table: 'Page',
        column: col('purgeAfter', 'timestamptz', {
          codecRef: { codecId: 'pg/timestamptz-date@1' },
        }),
      }),
      this.createIndex({
        schema: 'public',
        table: 'Page',
        index: 'Page_purgeAfter_idx',
        columns: ['purgeAfter'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PagePurge',
        index: 'PagePurge_pageId_idx',
        columns: ['pageId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PagePurge',
        index: 'PagePurge_workspaceId_requestedAt_idx',
        columns: ['workspaceId', 'requestedAt'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
