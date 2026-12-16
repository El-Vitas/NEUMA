#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/3df9c9aaba4ed1928e1018cf25c9e3f3aadb06967fe8b8a206d79ba4bc59a73a/contract';
import endContract from '../../snapshots/3df9c9aaba4ed1928e1018cf25c9e3f3aadb06967fe8b8a206d79ba4bc59a73a/contract.json' with {
  type: 'json',
};
import type { Contract as Start } from '../../snapshots/c6e1016442269f9da97cf0a77e9565df0e7b7864cf427e5de4533ab94c228add/contract';
import startContract from '../../snapshots/c6e1016442269f9da97cf0a77e9565df0e7b7864cf427e5de4533ab94c228add/contract.json' with {
  type: 'json',
};
import { Migration, MigrationCLI, rawSql } from '@prisma/orm-postgres/migration';

const isTrue = (description: string, sql: string) => [{ description, sql }];

const indexExists = (name: string): string =>
  `SELECT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = '${name}')`;

const expressionIndex = (name: string, expression: string) =>
  rawSql({
    id: `index.Block.${name}`,
    label: `Create index "${name}"`,
    operationClass: 'additive',
    target: { id: 'postgres' },
    precheck: isTrue('not done yet', `SELECT NOT (${indexExists(name).replace('SELECT ', '')})`),
    execute: isTrue(`Create index "${name}"`, `CREATE INDEX "${name}" ON "public"."Block" ((${expression}))`),
    postcheck: isTrue('done', indexExists(name)),
  });

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createIndex({
        schema: 'public',
        table: 'Block',
        index: 'Block_spaceId_changeXid_idx',
        columns: ['spaceId', 'changeXid'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Block',
        index: 'Block_spaceId_editedAt_idx',
        columns: ['spaceId', 'editedAt'],
      }),
      expressionIndex('Block_properties_assetId_idx', `properties->>'assetId'`),
      expressionIndex('Block_format_icon_assetId_idx', `format->'icon'->>'assetId'`),
      expressionIndex('Block_format_cover_assetId_idx', `format->'cover'->>'assetId'`),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
