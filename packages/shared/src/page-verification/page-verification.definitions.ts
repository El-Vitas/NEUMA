export const PAGE_VERIFICATION_STATUSES = ['UNVERIFIED', 'VERIFIED', 'EXPIRED'] as const;

export type PageVerificationStatus = (typeof PAGE_VERIFICATION_STATUSES)[number];

/** More people than this would never all answer. */
export const PAGE_APPROVERS_MAX = 10;

export const PAGE_REVIEW_STATUS = {
  none: 'NONE',
  pending: 'PENDING',
  rejected: 'REJECTED',
  verified: 'VERIFIED',
} as const;

export type PageReviewStatus = (typeof PAGE_REVIEW_STATUS)[keyof typeof PAGE_REVIEW_STATUS];

export const PAGE_REVIEW_DECISION = {
  accepted: 'ACCEPTED',
  pending: 'PENDING',
  rejected: 'REJECTED',
} as const;

export type PageReviewDecision = (typeof PAGE_REVIEW_DECISION)[keyof typeof PAGE_REVIEW_DECISION];

export interface PageApprover {
  readonly decidedAt: Date | null;
  readonly decision: PageReviewDecision;
  /** Decided through an access token rather than by hand. */
  readonly isByAgent: boolean;
  readonly name: string;
  readonly userId: string;
}

export interface PageReview {
  readonly approvers: readonly PageApprover[];
  readonly canDecide: boolean;
  readonly canManage: boolean;
  readonly expiresAt: Date | null;
  readonly isProtected: boolean;
  readonly requestedById: null | string;
  readonly revision: string;
  readonly status: PageReviewStatus;
}
