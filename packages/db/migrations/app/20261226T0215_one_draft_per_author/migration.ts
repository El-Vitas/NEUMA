#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/23c6c8b4369cce8f07d33dbee8667fe8807c719b5b23dc9866671ff5d64ac80d/contract';
import startContract from '../../snapshots/23c6c8b4369cce8f07d33dbee8667fe8807c719b5b23dc9866671ff5d64ac80d/contract.json' with {
  type: 'json',
};
import type { Contract as End } from '../../snapshots/7aab21dda4353f53b37a1f24b5e95c6d4f610d1ae537446a783e2d091a6a836d/contract';
import endContract from '../../snapshots/7aab21dda4353f53b37a1f24b5e95c6d4f610d1ae537446a783e2d091a6a836d/contract.json' with {
  type: 'json',
};
import { Migration, MigrationCLI, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createIndex({
        schema: 'public',
        table: 'PageProposal',
        index: 'PageProposal_pageId_authorId_draft_key',
        columns: ['pageId', 'authorId'],
        extras: { where: sql`(status = 'DRAFT'::"ProposalStatus")`, unique: true },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
