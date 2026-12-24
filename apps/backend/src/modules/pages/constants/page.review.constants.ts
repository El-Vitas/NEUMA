import { PAGE_REVIEW_DECISION } from '@neuma/shared';

export const PAGE_REVISION_LENGTH = 16;

/** What an approver holds before answering, and again once their answer stops counting. */
export const PAGE_APPROVER_UNDECIDED = {
  acceptedRevision: null,
  decidedAt: null,
  decidedByTokenId: null,
  decision: PAGE_REVIEW_DECISION.pending,
} as const;
