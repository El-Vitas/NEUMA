import { PAGE_PROPOSAL_STATUS, PAGE_REVIEW_DECISION } from '@neuma/shared';

export const PAGE_REVISION_LENGTH = 16;

export const PAGE_PROPOSAL_BLOCK_ID_MAX_LENGTH = 64;

export const MILLISECONDS_PER_DAY = 86_400_000;

export const PAGE_REVIEW_HISTORY_MAX = 100;

export const PAGE_EXPIRY_NOTICE_BATCH = 200;

export const PAGE_EXPIRY_NOTICE_INTERVAL_MS = 3_600_000;

/** The most pages one person's pending list is built from. */
export const REVIEW_PENDING_MAX = 100;

export const PAGE_PROPOSAL_APPLY_LOCK_PREFIX = 'page-proposal-apply:';

/** The states in which a proposal can still be rewritten. */
export const PAGE_PROPOSAL_EDITABLE_STATUSES = [
  PAGE_PROPOSAL_STATUS.draft,
  PAGE_PROPOSAL_STATUS.open,
  PAGE_PROPOSAL_STATUS.changesRequested,
] as const;

/** The states in which the approvers are still being heard. */
export const PAGE_PROPOSAL_ANSWERABLE_STATUSES = [
  PAGE_PROPOSAL_STATUS.open,
  PAGE_PROPOSAL_STATUS.changesRequested,
] as const;

/** What an approver holds before answering, and again once their answer stops counting. */
export const PAGE_APPROVER_UNDECIDED = {
  acceptedRevision: null,
  decidedAt: null,
  decidedByTokenId: null,
  decision: PAGE_REVIEW_DECISION.pending,
} as const;
