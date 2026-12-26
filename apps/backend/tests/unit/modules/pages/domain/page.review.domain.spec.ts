import { describe, expect, it } from 'bun:test';
import { canSeePendingReview } from '@/modules/pages/domain/page.review.domain';

const nobody = { canManage: false, canWrite: false, isApprover: false, isRequester: false };

describe('canSeePendingReview', () => {
  it('hides a review without the seal from somebody who only reads the page', () => {
    expect(canSeePendingReview(nobody)).toBe(false);
  });

  it.each(['canManage', 'canWrite', 'isApprover', 'isRequester'] as const)('shows it when %s', (reason) => {
    expect(canSeePendingReview({ ...nobody, [reason]: true })).toBe(true);
  });
});
