import { describe, expect, it } from 'bun:test';
import { isReviewedPageNotOnScreen } from '@/modules/pages/trust/lib/pages.review.lib';

const WRITTEN = new Date('2026-12-01T10:00:00Z');
const LATER = new Date('2026-12-01T11:00:00Z');
const reviewed = { pageTitle: 'Shipping', pageUpdatedAt: WRITTEN };

describe('isReviewedPageNotOnScreen', () => {
  it('accepts a screen that shows the title and the text under review', () => {
    expect(isReviewedPageNotOnScreen({ shownAt: WRITTEN, shownTitle: 'Shipping' }, reviewed)).toBe(false);
  });

  it('notices text written after the screen was loaded', () => {
    const changed = { ...reviewed, pageUpdatedAt: LATER };

    expect(isReviewedPageNotOnScreen({ shownAt: WRITTEN, shownTitle: 'Shipping' }, changed)).toBe(true);
  });

  it('trusts the text of a screen that follows the page by itself', () => {
    const changed = { ...reviewed, pageUpdatedAt: LATER };

    expect(isReviewedPageNotOnScreen({ shownAt: null, shownTitle: 'Shipping' }, changed)).toBe(false);
  });

  it('notices another title even where the text follows the page, since the title does not', () => {
    const renamed = { ...reviewed, pageTitle: 'Shipping times' };

    expect(isReviewedPageNotOnScreen({ shownAt: null, shownTitle: 'Shipping' }, renamed)).toBe(true);
  });

  it('ignores blank space around a title being typed', () => {
    expect(isReviewedPageNotOnScreen({ shownAt: null, shownTitle: 'Shipping ' }, reviewed)).toBe(false);
  });
});
