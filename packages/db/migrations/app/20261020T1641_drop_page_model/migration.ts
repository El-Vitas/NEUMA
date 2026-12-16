#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/8828adf596d2588b3f9a465fea748a6c349b4ebb1fd16c66f8f19b6370475d7c/contract';
import startContract from '../../snapshots/8828adf596d2588b3f9a465fea748a6c349b4ebb1fd16c66f8f19b6370475d7c/contract.json' with {
  type: 'json',
};
import type { Contract as End } from '../../snapshots/b1f2ab36542dec79a9cba8a48ae627904feff3db03680c6427afe1a33a4ba565/contract';
import endContract from '../../snapshots/b1f2ab36542dec79a9cba8a48ae627904feff3db03680c6427afe1a33a4ba565/contract.json' with {
  type: 'json',
};
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropTable({ schema: 'public', table: 'CollaborationSnapshot' }),
      this.dropTable({ schema: 'public', table: 'OutboxDelivery' }),
      this.dropTable({ schema: 'public', table: 'OutboxEvent' }),
      this.dropTable({ schema: 'public', table: 'PageBlock' }),
      this.dropTable({ schema: 'public', table: 'PageLink' }),
      this.dropTable({ schema: 'public', table: 'Page' }),
      this.dropTable({ schema: 'public', table: 'SearchDocument' }),
      this.dropNativeEnumType({ schema: 'public', typeName: 'OutboxConsumer' }),
      this.dropNativeEnumType({ schema: 'public', typeName: 'OutboxStatus' }),
      this.dropNativeEnumType({ schema: 'public', typeName: 'SearchIndexingState' }),
      this.dropNativeEnumType({ schema: 'public', typeName: 'SearchSourceType' }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
