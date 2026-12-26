import type { PageReviewDecision, ReviewPendingKind } from '@neuma/shared';
import type {
  PageAccessDeniedError,
  PageApproverDecisionForbiddenError,
  PageApproverInvalidError,
  PageReviewOutdatedError,
} from '../domain/page.error';
import type { PageReviewSubject } from '../domain/page.review.domain.types';

export interface PageVerificationAsk {
  readonly expiresAt: Date | null;
  readonly requestedById: string;
}

export interface PageApproverList {
  readonly approverIds: readonly string[];
  readonly ask: PageVerificationAsk;
  readonly isAskedAgain: boolean;
}

export interface PageDecisionRecord {
  readonly acceptedRevision: null | string;
  readonly decision: PageReviewDecision;
  readonly tokenId: null | string;
  readonly userId: string;
}

export interface PageApproverRequest {
  /** Choosing oneself counts as accepting, unless the token acting may not approve. */
  readonly acceptsForSelf: boolean;
  readonly approverIds: readonly string[];
  readonly expiresAt: Date | null;
  /** False for a token that may not approve: the list it sends must keep everybody already on it. */
  readonly mayRemoveApprovers?: boolean;
}

export interface PageApprovalDecision {
  readonly accepted: boolean;
  readonly revision: string;
}

export interface PageUnderReview {
  readonly blockIds: readonly string[];
  readonly revision: string;
  readonly subject: PageReviewSubject;
}

export interface PendingVerification {
  readonly askedAt: Date;
  readonly pageId: string;
}

export interface PendingProposal {
  readonly id: string;
  readonly label: string;
  readonly pageId: string;
  readonly since: Date;
}

/** One thing waiting for a person, before its page has been read. */
export interface PendingEntry {
  readonly kind: ReviewPendingKind;
  readonly label: string;
  readonly pageId: string;
  readonly proposalId: null | string;
  readonly since: Date;
}

export type PageReviewFailure =
  PageAccessDeniedError | PageApproverDecisionForbiddenError | PageApproverInvalidError | PageReviewOutdatedError;
