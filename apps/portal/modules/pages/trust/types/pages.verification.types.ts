import type { PageReview } from '@neuma/shared';
import type { PageAuthor } from '../../types/pages.types';

export interface UsePageReviewInput {
  readonly onVerificationChange: (fields: PageVerificationChange) => void;
  readonly pageId: string;
  readonly spaceId: string;
}

export interface PageReviewState {
  readonly review: PageReview;
  readonly verification: PageVerificationChange;
}

export interface PageVerificationChange {
  readonly verificationExpiresAt: Date | null;
  readonly verifiedAt: Date | null;
  readonly verifiedBy: null | PageAuthor;
}
