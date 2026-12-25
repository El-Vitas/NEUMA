#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/4997880e9f7baa402f2676b49041105a3f399ad51139fdf188752edc9b4a3aa4/contract';
import startContract from '../../snapshots/4997880e9f7baa402f2676b49041105a3f399ad51139fdf188752edc9b4a3aa4/contract.json' with {
  type: 'json',
};
import type { Contract as End } from '../../snapshots/adfd20fb0cf707d1b8c86bc03450cd04190fba60bef1ec4aa4edced2a8c3c6e5/contract';
import endContract from '../../snapshots/adfd20fb0cf707d1b8c86bc03450cd04190fba60bef1ec4aa4edced2a8c3c6e5/contract.json' with {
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
        typeName: 'ProposalDecision',
        members: ['APPROVED', 'REJECTED', 'CHANGES_REQUESTED'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'ProposalStatus',
        members: ['DRAFT', 'OPEN', 'CHANGES_REQUESTED', 'REJECTED', 'APPLIED'],
      }),
      this.createTable({
        schema: 'public',
        table: 'PageProposal',
        columns: [
          col('appliedById', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('authorId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('authorTokenId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('baseContent', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
          col('baseTitle', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('baseValues', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
          col('closedAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-date@1' } }),
          col('content', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('label', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('pageId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('reason', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('revision', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('sentAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-date@1' } }),
          col('status', '"ProposalStatus"', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ProposalStatus' } },
          }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('trashes', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('values', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'PageProposal_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'PageProposalComment',
        columns: [
          col('authorId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('blockId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('body', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('parentId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('proposalId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'PageProposalComment_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'PageProposalReview',
        columns: [
          col('comment', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('decidedByTokenId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('decision', '"ProposalDecision"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ProposalDecision' } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('proposalId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('proposalRevision', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'PageProposalReview_pkey' })],
      }),
      this.addColumn({
        schema: 'public',
        table: 'PageVersion',
        column: col('proposalId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.createIndex({
        schema: 'public',
        table: 'PageProposal',
        index: 'PageProposal_authorId_idx',
        columns: ['authorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PageProposal',
        index: 'PageProposal_pageId_status_idx',
        columns: ['pageId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PageProposalComment',
        index: 'PageProposalComment_authorId_idx',
        columns: ['authorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PageProposalComment',
        index: 'PageProposalComment_proposalId_createdAt_idx',
        columns: ['proposalId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PageProposalReview',
        index: 'PageProposalReview_proposalId_createdAt_idx',
        columns: ['proposalId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PageProposalReview',
        index: 'PageProposalReview_userId_idx',
        columns: ['userId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PageProposal',
        foreignKey: {
          name: 'PageProposal_authorId_fkey',
          columns: ['authorId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PageProposal',
        foreignKey: {
          name: 'PageProposal_pageId_fkey',
          columns: ['pageId'],
          references: { schema: 'public', table: 'Block', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PageProposalComment',
        foreignKey: {
          name: 'PageProposalComment_authorId_fkey',
          columns: ['authorId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PageProposalComment',
        foreignKey: {
          name: 'PageProposalComment_proposalId_fkey',
          columns: ['proposalId'],
          references: { schema: 'public', table: 'PageProposal', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PageProposalReview',
        foreignKey: {
          name: 'PageProposalReview_proposalId_fkey',
          columns: ['proposalId'],
          references: { schema: 'public', table: 'PageProposal', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PageProposalReview',
        foreignKey: {
          name: 'PageProposalReview_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
