#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/4997880e9f7baa402f2676b49041105a3f399ad51139fdf188752edc9b4a3aa4/contract';
import endContract from '../../snapshots/4997880e9f7baa402f2676b49041105a3f399ad51139fdf188752edc9b4a3aa4/contract.json' with {
  type: 'json',
};
import type { Contract as Start } from '../../snapshots/80c217621fce78f32391bf844545f372e0102b2227a0a812ec73207007a3c49e/contract';
import startContract from '../../snapshots/80c217621fce78f32391bf844545f372e0102b2227a0a812ec73207007a3c49e/contract.json' with {
  type: 'json',
};
import { Migration, MigrationCLI, col, fn, lit, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'ReviewerDecision',
        members: ['PENDING', 'ACCEPTED', 'REJECTED'],
      }),
      this.createTable({
        schema: 'public',
        table: 'PageReviewer',
        columns: [
          col('acceptedRevision', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('decidedAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-date@1' } }),
          col('decidedByTokenId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('decision', '"ReviewerDecision"', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ReviewerDecision' } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('pageId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'PageReviewer_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'PageVerificationRequest',
        columns: [
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('expiresAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-date@1' } }),
          col('pageId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('requestedById', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['pageId'], { name: 'PageVerificationRequest_pkey' })],
      }),
      this.addColumn({
        schema: 'public',
        table: 'Block',
        column: col('reviewProtectedAt', 'timestamptz', {
          codecRef: { codecId: 'pg/timestamptz-date@1' },
        }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'PageReviewer',
        constraint: 'PageReviewer_pageId_userId_key',
        columns: ['pageId', 'userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PageReviewer',
        index: 'PageReviewer_userId_idx',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PageVerificationRequest',
        index: 'PageVerificationRequest_requestedById_idx',
        columns: ['requestedById'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PageReviewer',
        foreignKey: {
          name: 'PageReviewer_pageId_fkey',
          columns: ['pageId'],
          references: { schema: 'public', table: 'Block', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PageReviewer',
        foreignKey: {
          name: 'PageReviewer_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PageVerificationRequest',
        foreignKey: {
          name: 'PageVerificationRequest_pageId_fkey',
          columns: ['pageId'],
          references: { schema: 'public', table: 'Block', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PageVerificationRequest',
        foreignKey: {
          name: 'PageVerificationRequest_requestedById_fkey',
          columns: ['requestedById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
