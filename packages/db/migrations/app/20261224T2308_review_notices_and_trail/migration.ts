#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/23c6c8b4369cce8f07d33dbee8667fe8807c719b5b23dc9866671ff5d64ac80d/contract';
import endContract from '../../snapshots/23c6c8b4369cce8f07d33dbee8667fe8807c719b5b23dc9866671ff5d64ac80d/contract.json' with {
  type: 'json',
};
import type { Contract as Start } from '../../snapshots/adfd20fb0cf707d1b8c86bc03450cd04190fba60bef1ec4aa4edced2a8c3c6e5/contract';
import startContract from '../../snapshots/adfd20fb0cf707d1b8c86bc03450cd04190fba60bef1ec4aa4edced2a8c3c6e5/contract.json' with {
  type: 'json',
};
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addNativeEnumValue({
        schema: 'public',
        typeName: 'NotificationKind',
        value: 'PROPOSAL_SENT',
      }),
      this.addNativeEnumValue({
        schema: 'public',
        typeName: 'NotificationKind',
        value: 'PROPOSAL_ANSWERED',
      }),
      this.addNativeEnumValue({
        schema: 'public',
        typeName: 'NotificationKind',
        value: 'VERIFICATION_ASKED',
      }),
      this.addNativeEnumValue({
        schema: 'public',
        typeName: 'NotificationKind',
        value: 'VERIFICATION_REJECTED',
      }),
      this.addNativeEnumValue({
        schema: 'public',
        typeName: 'NotificationKind',
        value: 'VERIFICATION_EXPIRED',
      }),
      this.addNativeEnumValue({
        schema: 'public',
        typeName: 'NotificationKind',
        value: 'APPROVERS_CHANGED',
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'ReviewEventKind',
        members: ['APPROVERS_CHANGED', 'APPROVERS_REMOVED', 'VERIFICATION_REMOVED'],
      }),
      this.createTable({
        schema: 'public',
        table: 'PageReviewEvent',
        columns: [
          col('actorId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('approverIds', 'text[]', {
            notNull: true,
            default: lit([]),
            codecRef: { codecId: 'pg/text@1', many: true },
          }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('kind', '"ReviewEventKind"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ReviewEventKind' } },
          }),
          col('pageId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('tokenId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id'], { name: 'PageReviewEvent_pkey' }),
          checkExpression(
            'PageReviewEvent_approverIds_elem_not_null_24222719',
            sql`array_position("approverIds", NULL) IS NULL`,
          ),
        ],
      }),
      this.addColumn({
        schema: 'public',
        table: 'Notification',
        column: col('note', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'PageVerificationRequest',
        column: col('expiryNoticedAt', 'timestamptz', {
          codecRef: { codecId: 'pg/timestamptz-date@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('reviewNoticesOff', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.createIndex({
        schema: 'public',
        table: 'PageReviewEvent',
        index: 'PageReviewEvent_actorId_idx',
        columns: ['actorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PageReviewEvent',
        index: 'PageReviewEvent_pageId_createdAt_idx',
        columns: ['pageId', 'createdAt'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PageReviewEvent',
        foreignKey: {
          name: 'PageReviewEvent_actorId_fkey',
          columns: ['actorId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PageReviewEvent',
        foreignKey: {
          name: 'PageReviewEvent_pageId_fkey',
          columns: ['pageId'],
          references: { schema: 'public', table: 'Block', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
