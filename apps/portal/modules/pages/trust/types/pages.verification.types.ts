import type { PageReview, PageReviewEvent } from '@neuma/shared';
import type { PageAuthor } from '../../types/pages.types';

export interface PageReviewOnScreen {
  /** When the text on screen was written; null while the screen follows the page by itself. */
  readonly shownAt: Date | null;
  readonly shownTitle: string;
}

export interface UsePageReviewInput extends PageReviewOnScreen {
  readonly onVerificationChange: (fields: PageVerificationChange) => void;
  readonly pageId: string;
  readonly spaceId: string;
}

export interface PageReviewState {
  /** Empty for whoever may neither write the page nor approve it. */
  readonly history: readonly PageReviewEvent[];
  readonly pageTitle: string;
  readonly pageUpdatedAt: Date;
  readonly review: PageReview;
  readonly verification: PageVerificationChange;
}

export interface PageVerificationChange {
  readonly verificationExpiresAt: Date | null;
  readonly verifiedAt: Date | null;
  readonly verifiedBy: null | PageAuthor;
}
