import { PAGE_REVIEW_DECISION } from '@neuma/shared';

export const PAGE_REVISION_LENGTH = 16;

export const MILLISECONDS_PER_DAY = 86_400_000;

export const PAGE_REVIEW_HISTORY_MAX = 100;

export const PAGE_EXPIRY_NOTICE_BATCH = 200;

export const PAGE_EXPIRY_NOTICE_INTERVAL_MS = 3_600_000;

/** The most pages one person's pending list is built from. */
export const REVIEW_PENDING_MAX = 100;

/** What an approver holds before answering, and again once their answer stops counting. */
export const PAGE_APPROVER_UNDECIDED = {
  acceptedRevision: null,
  decidedAt: null,
  decidedByTokenId: null,
  decision: PAGE_REVIEW_DECISION.pending,
} as const;
