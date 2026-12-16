#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/11983731352052da21c207c64d36eef10a0b60f7b48685972bfb84165d7cd436/contract';
import startContract from '../../snapshots/11983731352052da21c207c64d36eef10a0b60f7b48685972bfb84165d7cd436/contract.json' with {
  type: 'json',
};
import type { Contract as End } from '../../snapshots/c6e1016442269f9da97cf0a77e9565df0e7b7864cf427e5de4533ab94c228add/contract';
import endContract from '../../snapshots/c6e1016442269f9da97cf0a77e9565df0e7b7864cf427e5de4533ab94c228add/contract.json' with {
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
        typeName: 'DatabasePropertyType',
        value: 'FORMULA',
      }),
      this.addNativeEnumValue({
        schema: 'public',
        typeName: 'DatabasePropertyType',
        value: 'ROLLUP',
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
