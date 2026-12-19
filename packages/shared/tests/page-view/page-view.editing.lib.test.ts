import { describe, expect, test as it } from 'bun:test';
import { makeSchemaViewDefault, removeSchemaView } from '../../src/page-view/page-view.editing.lib.js';

const table = { configuration: {}, isDefault: true, name: 'Table', type: 'TABLE' };
const board = { configuration: {}, isDefault: false, name: 'Board', type: 'BOARD' };

describe('removeSchemaView', () => {
  it('removes the view somebody pointed at', () => {
    expect(removeSchemaView([table, board], 'Board').map((view) => view.name)).toEqual(['Table']);
  });

  it('refuses to remove the last view', () => {
    expect(removeSchemaView([table], 'Table')).toEqual([table]);
  });

  it('hands the lead to another view when the one removed was leading', () => {
    const views = removeSchemaView([table, board], 'Table');

    expect(views).toEqual([{ ...board, isDefault: true }]);
  });

  it('leaves alone a view nobody named', () => {
    expect(removeSchemaView([table, board], 'Calendar')).toEqual([table, board]);
  });
});

describe('makeSchemaViewDefault', () => {
  it('hands the lead to the view named, and takes it from the one that had it', () => {
    expect(makeSchemaViewDefault([table, board], 'Board').map((view) => view.isDefault)).toEqual([false, true]);
  });

  it('leaves alone a view nobody named', () => {
    expect(makeSchemaViewDefault([table, board], 'Calendar')).toEqual([table, board]);
  });
});
