#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/ea4eb2f0dcc9875a69d6c732d1deb07e58aa54ed3a69817a72f6932ccc576b3d/contract';
import startContract from '../../snapshots/ea4eb2f0dcc9875a69d6c732d1deb07e58aa54ed3a69817a72f6932ccc576b3d/contract.json' with {
  type: 'json',
};
import type { Contract as End } from '../../snapshots/11983731352052da21c207c64d36eef10a0b60f7b48685972bfb84165d7cd436/contract';
import endContract from '../../snapshots/11983731352052da21c207c64d36eef10a0b60f7b48685972bfb84165d7cd436/contract.json' with {
  type: 'json',
};
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addNativeEnumValue({
        schema: 'public',
        typeName: 'DatabaseViewType',
        value: 'TIMELINE',
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
