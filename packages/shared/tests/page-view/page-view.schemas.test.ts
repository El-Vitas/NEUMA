import { describe, expect, test as it } from 'bun:test';
import {
  EMPTY_PAGE_VIEW_CONFIGURATION,
  pageViewConfigurationSchema,
  readPageViewConfiguration,
} from '../../src/page-view/page-view.schemas.js';
import type { PageFilterCondition } from '../../src/page-view/page-view.types.js';
import {
  PAGE_FILTER_GROUP_OPERATOR,
  PAGE_FILTER_OPERATOR,
  PAGE_SORT_DIRECTION,
} from '../../src/page-view/page-view.types.js';

const doingCondition: PageFilterCondition = {
  kind: 'CONDITION',
  operator: PAGE_FILTER_OPERATOR.IS,
  propertyKey: 'status',
  value: 'doing',
};

describe('reading a stored view configuration', () => {
  it('reads grouping, filter and sorts', () => {
    const stored = {
      filter: doingCondition,
      groupBy: 'status',
      sorts: [{ direction: PAGE_SORT_DIRECTION.ASCENDING, propertyKey: 'title' }],
    };

    expect(readPageViewConfiguration(stored)).toEqual({
      ...EMPTY_PAGE_VIEW_CONFIGURATION,
      filter: doingCondition,
      groupBy: 'status',
      sorts: [{ direction: PAGE_SORT_DIRECTION.ASCENDING, propertyKey: 'title' }],
    });
  });

  it('reads the second grouping, which lays bands across the columns', () => {
    expect(readPageViewConfiguration({ groupBy: 'status', subGroupBy: 'priority' })).toEqual({
      ...EMPTY_PAGE_VIEW_CONFIGURATION,
      groupBy: 'status',
      subGroupBy: 'priority',
    });
  });

  it('reads a configuration that only carries grouping', () => {
    expect(readPageViewConfiguration({ groupBy: 'status' })).toEqual({
      ...EMPTY_PAGE_VIEW_CONFIGURATION,
      groupBy: 'status',
    });
  });

  it('reads what a board keeps about its own columns, which is of the view and not of the values', () => {
    const stored = { collapsedGroups: ['done'], columnLimits: { todo: 5 }, hidesUnassignedColumn: true };

    expect(readPageViewConfiguration(stored)).toEqual({ ...EMPTY_PAGE_VIEW_CONFIGURATION, ...stored });
  });

  it('reads what a table keeps about its own columns: how wide, and how many stay put', () => {
    const stored = { columnWidths: { dueDate: 240 }, frozenColumns: 2 };

    expect(readPageViewConfiguration(stored)).toEqual({ ...EMPTY_PAGE_VIEW_CONFIGURATION, ...stored });
  });

  it('refuses a width nobody could read, and one that would not fit', () => {
    expect(pageViewConfigurationSchema.safeParse({ columnWidths: { dueDate: 10 } }).success).toBe(false);
    expect(pageViewConfigurationSchema.safeParse({ columnWidths: { dueDate: 5000 } }).success).toBe(false);
  });

  it('reads what each column says at its foot, by the property the column is', () => {
    expect(readPageViewConfiguration({ calculations: { dueDate: 'COUNT_EMPTY', tokens: 'SUM' } }).calculations).toEqual(
      {
        dueDate: 'COUNT_EMPTY',
        tokens: 'SUM',
      },
    );
  });

  it('reads what a timeline keeps: where a row ends, and how long a day is drawn', () => {
    const stored = { dateProperty: 'begin', dateScale: 'WEEK', endDateProperty: 'due' } as const;

    expect(readPageViewConfiguration(stored)).toEqual({ ...EMPTY_PAGE_VIEW_CONFIGURATION, ...stored });
  });

  it('a view that never chose a scale opens by month, with no end property and no cover', () => {
    const configuration = readPageViewConfiguration({});

    expect(configuration.dateScale).toBe('MONTH');
    expect(configuration.endDateProperty).toBeNull();
    expect(configuration.coverProperty).toBeNull();
    expect(configuration.cardSize).toBe('MEDIUM');
  });

  it('reads what a gallery or a board keeps about its cards: the size and where the cover comes from', () => {
    const stored = { cardSize: 'LARGE', coverProperty: 'photos' } as const;

    expect(readPageViewConfiguration(stored)).toEqual({ ...EMPTY_PAGE_VIEW_CONFIGURATION, ...stored });
  });

  it('refuses a scale or a card size that does not exist', () => {
    expect(pageViewConfigurationSchema.safeParse({ dateScale: 'YEAR' }).success).toBe(false);
    expect(pageViewConfigurationSchema.safeParse({ cardSize: 'HUGE' }).success).toBe(false);
  });

  it('reads the columns whose text is wrapped one by one', () => {
    const stored = { columnWraps: { notes: true } };

    expect(readPageViewConfiguration(stored).columnWraps).toEqual({ notes: true });
    expect(pageViewConfigurationSchema.safeParse({ columnWraps: { notes: false } }).success).toBe(false);
  });

  it('keeps the rest of the configuration when it carries an unknown key', () => {
    expect(readPageViewConfiguration({ groupBy: 'status', unknownKey: 'ignored' }).groupBy).toBe('status');
  });

  it('falls back to an empty configuration when the stored value is unusable', () => {
    expect(readPageViewConfiguration({ sorts: 'not-a-list' })).toEqual(EMPTY_PAGE_VIEW_CONFIGURATION);
    expect(readPageViewConfiguration(null)).toEqual(EMPTY_PAGE_VIEW_CONFIGURATION);
  });
});

describe('validating a view configuration before it is stored', () => {
  it('accepts a nested filter group', () => {
    const configuration = {
      filter: {
        conditions: [doingCondition, { conditions: [doingCondition], kind: 'GROUP', operator: 'OR' }],
        kind: 'GROUP',
        operator: PAGE_FILTER_GROUP_OPERATOR.AND,
      },
    };

    expect(pageViewConfigurationSchema.safeParse(configuration).success).toBe(true);
  });

  it('rejects an unknown key', () => {
    expect(pageViewConfigurationSchema.safeParse({ groupBy: 'status', unknownKey: 1 }).success).toBe(false);
  });

  it('accepts a range of days as the value of a date condition, which matches what overlaps it', () => {
    const window = {
      conditions: [
        {
          kind: 'CONDITION',
          operator: 'IS',
          propertyKey: 'when',
          value: { end: '2026-09-30', start: '2026-09-01' },
        },
      ],
      kind: 'GROUP',
      operator: 'AND',
    };

    expect(pageViewConfigurationSchema.safeParse({ filter: window }).success).toBe(true);
  });

  it('rejects a range of days that is not made of a start and an end', () => {
    const odd = { kind: 'CONDITION', operator: 'IS', propertyKey: 'when', value: { from: '2026-09-01' } };

    expect(pageViewConfigurationSchema.safeParse({ filter: odd }).success).toBe(false);
  });

  it('rejects an unknown operator', () => {
    expect(
      pageViewConfigurationSchema.safeParse({ filter: { ...doingCondition, operator: 'MATCHES_REGEX' } }).success,
    ).toBe(false);
  });

  it('accepts the properties a view chooses to show', () => {
    expect(pageViewConfigurationSchema.safeParse({ visibleProperties: ['status', 'assignee'] }).success).toBe(true);
  });

  it('tells apart choosing nothing from not choosing', () => {
    expect(readPageViewConfiguration({}).visibleProperties).toBeNull();
    expect(readPageViewConfiguration({ visibleProperties: [] }).visibleProperties).toEqual([]);
  });

  it('reads back the properties a view chose', () => {
    expect(readPageViewConfiguration({ visibleProperties: ['status'] }).visibleProperties).toEqual(['status']);
  });

  it('rejects a filter nested deeper than allowed', () => {
    const tooDeep = {
      conditions: [
        {
          conditions: [{ conditions: [doingCondition], kind: 'GROUP', operator: 'OR' }],
          kind: 'GROUP',
          operator: 'OR',
        },
      ],
      kind: 'GROUP',
      operator: 'AND',
    };

    expect(pageViewConfigurationSchema.safeParse({ filter: tooDeep }).success).toBe(false);
  });

  it('refuses an absurdly deep filter without running out of stack', () => {
    let filter: unknown = doingCondition;
    for (let level = 0; level < 20_000; level += 1) {
      filter = { conditions: [filter], kind: 'GROUP', operator: 'AND' };
    }

    const outcome = pageViewConfigurationSchema.safeParse({ filter });

    expect(outcome.success).toBe(false);
  });
});
