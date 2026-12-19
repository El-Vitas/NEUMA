import { describe, expect, test as it } from 'bun:test';
import { readVisiblePropertyKeys } from '../../src/page-view/page-view.visibility.lib.js';

const available = ['status', 'assignee', 'dueDate'];

describe('readVisiblePropertyKeys', () => {
  it('shows everything when the view chose nothing', () => {
    expect(readVisiblePropertyKeys(null, available)).toEqual(available);
  });

  it('shows what the view chose, in the order it chose', () => {
    expect(readVisiblePropertyKeys(['dueDate', 'status'], available)).toEqual(['dueDate', 'status']);
  });

  it('shows nothing when the view chose nothing on purpose', () => {
    expect(readVisiblePropertyKeys([], available)).toEqual([]);
  });

  it('leaves out what the collection no longer has', () => {
    expect(readVisiblePropertyKeys(['status', 'removed'], available)).toEqual(['status']);
  });

  it('shows a property once even when the view names it twice', () => {
    expect(readVisiblePropertyKeys(['status', 'status'], available)).toEqual(['status']);
  });
});
