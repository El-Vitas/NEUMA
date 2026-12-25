export const PAGE_REVIEW_EVENT_KIND = {
  approversChanged: 'APPROVERS_CHANGED',
  approversRemoved: 'APPROVERS_REMOVED',
  verificationRemoved: 'VERIFICATION_REMOVED',
} as const;

export type PageReviewEventKind = (typeof PAGE_REVIEW_EVENT_KIND)[keyof typeof PAGE_REVIEW_EVENT_KIND];

export interface PageReviewEvent {
  readonly actorName: string;
  /** The approvers the page was left with. */
  readonly approverNames: readonly string[];
  readonly createdAt: string;
  readonly id: string;
  readonly isByAgent: boolean;
  readonly kind: PageReviewEventKind;
}

export const REVIEW_PENDING_KIND = {
  changes: 'changes',
  proposal: 'proposal',
  verification: 'verification',
} as const;

export type ReviewPendingKind = (typeof REVIEW_PENDING_KIND)[keyof typeof REVIEW_PENDING_KIND];

/** Past this many days without an answer, what is waiting stands out. */
export const REVIEW_OVERDUE_DAYS = 7;

export interface ReviewPendingItem {
  readonly isOverdue: boolean;
  readonly kind: ReviewPendingKind;
  /** The proposal's name; empty when it is the page itself that waits for approval. */
  readonly label: string;
  readonly pageId: string;
  readonly pageTitle: string;
  readonly proposalId: null | string;
  readonly since: string;
  readonly spaceId: string;
}
