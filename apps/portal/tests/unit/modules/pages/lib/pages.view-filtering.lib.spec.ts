import { describe, expect, it } from 'bun:test';
import type { PageFilter, PageFilterCondition, PageFilterGroup } from '@neuma/shared';
import { readPageViewConfiguration } from '@neuma/shared';
import {
  addViewFilterCondition,
  addViewFilterGroup,
  addViewSort,
  canNestFilterGroup,
  clearViewFilter,
  countFilterConditions,
  moveViewProperty,
  moveViewPropertySideways,
  readFilterConditionKey,
  readViewColumnWidths,
  readViewColumnWraps,
  readViewFilterRoot,
  readViewFrozenColumns,
  readViewHiddenGroups,
  readViewSorts,
  removeViewFilterNode,
  removeViewSort,
  setViewCardSize,
  setViewColumnWidth,
  setViewCoverProperty,
  setViewDateScale,
  setViewEndDateProperty,
  setViewFilterConditionOperator,
  setViewFilterConditionValue,
  setViewFilterGroupOperator,
  setViewFrozenColumns,
  toggleViewColumnWrap,
  toggleViewHiddenGroup,
  toggleViewSortDirection,
} from '@/modules/pages/collections/lib/pages.view-filtering.lib';
import type { PageSchemaProperty, PageSchemaViewDraft } from '@/modules/pages/collections/types/pages.schema.types';
import { asPropertyOptions, defaultConfig } from './pages.options.fixture';

const status: PageSchemaProperty = {
  config: defaultConfig,
  key: 'status',
  label: 'Status',
  options: asPropertyOptions('todo', 'done'),
  required: false,
  type: 'SELECT',
};
const dueDate: PageSchemaProperty = {
  config: defaultConfig,
  key: 'dueDate',
  label: 'Due date',
  options: null,
  required: false,
  type: 'DATE',
};

const table: PageSchemaViewDraft = { configuration: {}, isDefault: true, name: 'Table', type: 'TABLE' };
const other: PageSchemaViewDraft = { configuration: {}, isDefault: false, name: 'Board', type: 'BOARD' };

const views = [table, other];

const ROOT: readonly number[] = [];

const rootOf = (rewritten: readonly PageSchemaViewDraft[]): PageFilterGroup =>
  readViewFilterRoot(rewritten[0] as PageSchemaViewDraft);

const nodeAt = (rewritten: readonly PageSchemaViewDraft[], path: readonly number[]): PageFilter | undefined =>
  path.reduce<PageFilter | undefined>(
    (node, index) => (node !== undefined && node.kind === 'GROUP' ? node.conditions[index] : undefined),
    rootOf(rewritten),
  );

const conditionAt = (rewritten: readonly PageSchemaViewDraft[], path: readonly number[]): PageFilterCondition => {
  const node = nodeAt(rewritten, path);
  if (node === undefined || node.kind !== 'CONDITION') throw new Error(`No condition at ${path.join('.')}`);
  return node;
};

describe('reading what a view filters by', () => {
  it('reads an empty group from a view that never filtered', () => {
    expect(readViewFilterRoot(table)).toEqual({ conditions: [], kind: 'GROUP', operator: 'AND' });
  });

  it('reads a lone stored condition as a group holding it', () => {
    const stored: PageSchemaViewDraft = {
      ...table,
      configuration: { filter: { kind: 'CONDITION', operator: 'IS', propertyKey: 'status', value: 'todo' } },
    };

    expect(readViewFilterRoot(stored)).toEqual({
      conditions: [{ kind: 'CONDITION', operator: 'IS', propertyKey: 'status', value: 'todo' }],
      kind: 'GROUP',
      operator: 'AND',
    });
  });
});

describe('telling conditions apart', () => {
  const dueOn = (start: string): PageFilterCondition => ({
    kind: 'CONDITION',
    operator: 'IS',
    propertyKey: 'due',
    value: { start },
  });

  it('gives two dates of the same property different keys', () => {
    expect(readFilterConditionKey(dueOn('2026-01-01'))).not.toBe(readFilterConditionKey(dueOn('2026-02-01')));
  });
});

describe('adding a condition', () => {
  it('starts the condition with an operator that property admits', () => {
    const filtered = addViewFilterCondition(views, 'Table', ROOT, status);

    expect(rootOf(filtered).conditions).toEqual([
      { kind: 'CONDITION', operator: 'IS', propertyKey: 'status', value: null },
    ]);
  });

  it('gives a date a date operator, not the one a selection would take', () => {
    expect(conditionAt(addViewFilterCondition(views, 'Table', ROOT, dueDate), [0]).operator).toBe('IS');
  });

  it('does not add a second half-made condition on the same property', () => {
    const twice = addViewFilterCondition(addViewFilterCondition(views, 'Table', ROOT, status), 'Table', ROOT, status);

    expect(rootOf(twice).conditions).toHaveLength(1);
  });

  it('does add another condition on a property whose condition already says something', () => {
    const first = setViewFilterConditionValue(
      addViewFilterCondition(views, 'Table', ROOT, status),
      'Table',
      [0],
      'todo',
    );

    expect(rootOf(addViewFilterCondition(first, 'Table', ROOT, status)).conditions).toHaveLength(2);
  });

  it('leaves every other view alone', () => {
    const [, untouched] = addViewFilterCondition(views, 'Table', ROOT, status);

    expect(untouched).toEqual(other);
  });
});

describe('changing a condition', () => {
  const withCondition = addViewFilterCondition(views, 'Table', ROOT, status);

  it('changes the operator of the condition that was pointed at', () => {
    expect(conditionAt(setViewFilterConditionOperator(withCondition, 'Table', [0], 'IS_NOT'), [0]).operator).toBe(
      'IS_NOT',
    );
  });

  it('drops the value when the operator stops asking for one', () => {
    const withValue = setViewFilterConditionValue(withCondition, 'Table', [0], 'todo');

    expect(conditionAt(setViewFilterConditionOperator(withValue, 'Table', [0], 'IS_EMPTY'), [0]).value).toBeNull();
  });

  it('writes the value the condition compares against', () => {
    expect(conditionAt(setViewFilterConditionValue(withCondition, 'Table', [0], 'done'), [0]).value).toBe('done');
  });
});

describe('removing a node', () => {
  it('takes out the one pointed at and keeps the rest', () => {
    const withTwo = addViewFilterCondition(
      addViewFilterCondition(views, 'Table', ROOT, status),
      'Table',
      ROOT,
      dueDate,
    );

    expect(rootOf(removeViewFilterNode(withTwo, 'Table', [0])).conditions).toEqual([
      { kind: 'CONDITION', operator: 'IS', propertyKey: 'dueDate', value: null },
    ]);
  });

  it('leaves the view without a filter once the last condition goes', () => {
    const withOne = addViewFilterCondition(views, 'Table', ROOT, status);

    const [empty] = removeViewFilterNode(withOne, 'Table', [0]);

    expect((empty as PageSchemaViewDraft).configuration).toMatchObject({ filter: null });
  });
});

describe('clearing the filter', () => {
  it('leaves the view without a filter in one go', () => {
    const withTwo = addViewFilterCondition(
      addViewFilterCondition(views, 'Table', ROOT, status),
      'Table',
      ROOT,
      dueDate,
    );

    const [cleared] = clearViewFilter(withTwo, 'Table');

    expect((cleared as PageSchemaViewDraft).configuration).toMatchObject({ filter: null });
  });
});

describe('joining conditions', () => {
  it('switches between «y» and «o» without touching the conditions', () => {
    const withTwo = addViewFilterCondition(
      addViewFilterCondition(views, 'Table', ROOT, status),
      'Table',
      ROOT,
      dueDate,
    );

    const joined = setViewFilterGroupOperator(withTwo, 'Table', ROOT, 'OR');

    expect(rootOf(joined).operator).toBe('OR');
    expect(rootOf(joined).conditions).toHaveLength(2);
  });
});

describe('anidando grupos de condiciones', () => {
  const withGroup = addViewFilterGroup(addViewFilterCondition(views, 'Table', ROOT, status), 'Table', ROOT);

  it('opens a group that joins with «o» inside a root that joins with «y»', () => {
    expect(rootOf(withGroup).operator).toBe('AND');
    expect(nodeAt(withGroup, [1])).toEqual({ conditions: [], kind: 'GROUP', operator: 'OR' });
  });

  it('puts a condition inside the group it was asked for, not beside it', () => {
    const inside = addViewFilterCondition(withGroup, 'Table', [1], dueDate);

    expect(rootOf(inside).conditions).toHaveLength(2);
    expect(conditionAt(inside, [1, 0]).propertyKey).toBe('dueDate');
  });

  it('changes a nested condition without disturbing the one outside', () => {
    const inside = addViewFilterCondition(withGroup, 'Table', [1], dueDate);

    const changed = setViewFilterConditionValue(inside, 'Table', [1, 0], '2026-08-10');

    expect(conditionAt(changed, [1, 0]).value).toBe('2026-08-10');
    expect(conditionAt(changed, [0]).propertyKey).toBe('status');
  });

  it('joins a nested group on its own, apart from the root', () => {
    const joined = setViewFilterGroupOperator(withGroup, 'Table', [1], 'AND');

    expect(rootOf(joined).operator).toBe('AND');
    expect(nodeAt(joined, [1])).toMatchObject({ operator: 'AND' });
  });

  it('takes out a whole group, and everything it held with it', () => {
    const inside = addViewFilterCondition(withGroup, 'Table', [1], dueDate);

    expect(rootOf(removeViewFilterNode(inside, 'Table', [1])).conditions).toHaveLength(1);
  });

  // The contract allows three levels counting the condition, so a group inside a group does not fit.
  it('refuses to open a group inside a group', () => {
    expect(canNestFilterGroup(ROOT)).toBe(true);
    expect(canNestFilterGroup([1])).toBe(false);
    expect(addViewFilterGroup(withGroup, 'Table', [1])).toEqual(withGroup);
  });

  it('counts every condition there is, however deep it sits', () => {
    const inside = addViewFilterCondition(withGroup, 'Table', [1], dueDate);

    expect(countFilterConditions(rootOf(inside))).toBe(2);
  });
});

describe('ordering rows', () => {
  it('reads no order from a view that never ordered', () => {
    expect(readViewSorts(table)).toEqual([]);
  });

  it('adds an order that starts ascending', () => {
    const [ordered] = addViewSort(views, 'Table', 'dueDate');

    expect(readViewSorts(ordered as PageSchemaViewDraft)).toEqual([{ direction: 'ASCENDING', propertyKey: 'dueDate' }]);
  });

  it('does not order twice by the same property', () => {
    const [ordered] = addViewSort(addViewSort(views, 'Table', 'dueDate'), 'Table', 'dueDate');

    expect(readViewSorts(ordered as PageSchemaViewDraft)).toHaveLength(1);
  });

  it('turns one order around without disturbing the chain', () => {
    const chained = addViewSort(addViewSort(views, 'Table', 'dueDate'), 'Table', 'status');

    const [turned] = toggleViewSortDirection(chained, 'Table', 0);

    expect(readViewSorts(turned as PageSchemaViewDraft)).toEqual([
      { direction: 'DESCENDING', propertyKey: 'dueDate' },
      { direction: 'ASCENDING', propertyKey: 'status' },
    ]);
  });

  it('removes one order and keeps the others in their order', () => {
    const chained = addViewSort(addViewSort(views, 'Table', 'dueDate'), 'Table', 'status');

    const [left] = removeViewSort(chained, 'Table', 0);

    expect(readViewSorts(left as PageSchemaViewDraft)).toEqual([{ direction: 'ASCENDING', propertyKey: 'status' }]);
  });
});

describe('moviendo las columnas de una tabla', () => {
  const shown = [status.key, dueDate.key];
  const columnsOf = (rewritten: readonly PageSchemaViewDraft[]) =>
    readPageViewConfiguration(rewritten[0]?.configuration ?? {}).visibleProperties;

  // Without a stored list, moving one column would otherwise leave it as the only visible one.
  it('writes down what it was already showing before moving anything', () => {
    expect(columnsOf(moveViewProperty(views, 'Table', shown, 'dueDate', 'status'))).toEqual(['dueDate', 'status']);
  });

  it('puts it last when it was dropped after everything', () => {
    expect(columnsOf(moveViewProperty(views, 'Table', shown, 'status', null))).toEqual(['dueDate', 'status']);
  });

  it('leaves the view alone when it lands where it already was', () => {
    expect(columnsOf(moveViewProperty(views, 'Table', shown, 'status', 'status'))).toBeNull();
  });

  it('moves one place to each side with the keyboard', () => {
    expect(columnsOf(moveViewPropertySideways(views, 'Table', shown, 'status', 'LATER'))).toEqual([
      'dueDate',
      'status',
    ]);
    expect(columnsOf(moveViewPropertySideways(views, 'Table', shown, 'dueDate', 'EARLIER'))).toEqual([
      'dueDate',
      'status',
    ]);
  });

  it('refuses to walk off either end', () => {
    expect(moveViewPropertySideways(views, 'Table', shown, 'status', 'EARLIER')).toEqual(views);
    expect(moveViewPropertySideways(views, 'Table', shown, 'dueDate', 'LATER')).toEqual(views);
  });
});

describe('lo que una tabla guarda de sus propias columnas', () => {
  it('keeps a width, and how many columns stay put', () => {
    const [wide] = setViewColumnWidth(views, 'Table', 'status', 240);
    const [frozen] = setViewFrozenColumns(views, 'Table', 2);

    expect(readViewColumnWidths(wide as PageSchemaViewDraft)).toEqual({ status: 240 });
    expect(readViewFrozenColumns(frozen as PageSchemaViewDraft)).toBe(2);
  });

  it('refuses to freeze a negative number of columns', () => {
    const [frozen] = setViewFrozenColumns(views, 'Table', -3);

    expect(readViewFrozenColumns(frozen as PageSchemaViewDraft)).toBe(0);
  });
});

describe('lo que una vista guarda de sus fechas y de sus tarjetas', () => {
  const configurationOf = (updated: readonly PageSchemaViewDraft[]) =>
    readPageViewConfiguration(updated.find((view) => view.name === 'Table')?.configuration);

  it('keeps the property a timeline ends in, and takes it off again', () => {
    expect(configurationOf(setViewEndDateProperty(views, 'Table', 'dueDate')).endDateProperty).toBe('dueDate');
    const withEnd = setViewEndDateProperty(views, 'Table', 'dueDate');
    expect(configurationOf(setViewEndDateProperty(withEnd, 'Table', null)).endDateProperty).toBeNull();
  });

  it('keeps how much time one screen holds', () => {
    expect(configurationOf(setViewDateScale(views, 'Table', 'WEEK')).dateScale).toBe('WEEK');
  });

  it('keeps how big the cards are, and where their cover comes from', () => {
    expect(configurationOf(setViewCardSize(views, 'Table', 'LARGE')).cardSize).toBe('LARGE');
    expect(configurationOf(setViewCoverProperty(views, 'Table', 'photos')).coverProperty).toBe('photos');
    const covered = setViewCoverProperty(views, 'Table', 'photos');
    expect(configurationOf(setViewCoverProperty(covered, 'Table', null)).coverProperty).toBeNull();
  });

  it('wraps the text of one column and leaves the others as they were', () => {
    const wrapped = toggleViewColumnWrap(views, 'Table', 'status');

    expect(readViewColumnWraps(wrapped.find((view) => view.name === 'Table') as PageSchemaViewDraft)).toEqual({
      status: true,
    });
    expect(readViewColumnWraps(toggleViewColumnWrap(wrapped, 'Table', 'status')[0] as PageSchemaViewDraft)).toEqual({});
  });

  it('raises a short row to a medium one when a column starts to wrap, since the extra lines would be cut off', () => {
    const wrapped = toggleViewColumnWrap(views, 'Table', 'status');

    expect(readPageViewConfiguration(wrapped.find((view) => view.name === 'Table')?.configuration).rowHeight).toBe(
      'MEDIUM',
    );
  });

  it('hides a group and shows it again', () => {
    const hidden = toggleViewHiddenGroup(views, 'Table', 'done');

    expect(readViewHiddenGroups(hidden.find((view) => view.name === 'Table') as PageSchemaViewDraft)).toEqual(['done']);
    expect(readViewHiddenGroups(toggleViewHiddenGroup(hidden, 'Table', 'done')[0] as PageSchemaViewDraft)).toEqual([]);
  });

  it('touches only the view it was asked about', () => {
    const updated = setViewDateScale(views, 'Table', 'DAY');

    expect(updated.find((view) => view.name === 'Board')).toEqual(other);
  });
});
