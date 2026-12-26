import {
  canManageWorkspace,
  PAGE_REVIEW_DECISION,
  PAGE_REVIEW_STATUS,
  type PageApprover,
  type PageReviewStatus,
} from '@neuma/shared';
import { PAGE_APPROVERS_TO_PROTECT } from './page.review.domain.constants';
import type { PageReviewSubject, PageReviewViewer, StoredPageApprover } from './page.review.domain.types';

/** Asking for approval is choosing who vouches, so it stays with the author and whoever administers the space. */
export const canManagePageReview = (subject: PageReviewSubject, viewer: PageReviewViewer): boolean =>
  canManageWorkspace(viewer.role) || subject.createdById === viewer.userId || subject.spaceOwnerId === viewer.userId;

/** Until the seal is given, who is asked is between whoever asked, the approvers and those who write the page. */
export const canSeePendingReview = (viewer: {
  readonly canManage: boolean;
  readonly canWrite: boolean;
  readonly isApprover: boolean;
  readonly isRequester: boolean;
}): boolean => viewer.canManage || viewer.canWrite || viewer.isApprover || viewer.isRequester;

/** An acceptance of an older text is no acceptance of this one. */
export const settleApprover = (approver: StoredPageApprover, revision: string): PageApprover => {
  const isStale = approver.decision === PAGE_REVIEW_DECISION.accepted && approver.acceptedRevision !== revision;
  const decision = isStale ? PAGE_REVIEW_DECISION.pending : approver.decision;
  return {
    decidedAt: isStale ? null : approver.decidedAt,
    decision,
    isByAgent: !isStale && approver.decidedByTokenId !== null,
    name: approver.name,
    userId: approver.userId,
  };
};

export const haveAllAccepted = (approvers: readonly PageApprover[]): boolean =>
  approvers.length > 0 && approvers.every((approver) => approver.decision === PAGE_REVIEW_DECISION.accepted);

export const isPageProtectedByReview = (
  { reviewProtectedAt }: Pick<PageReviewSubject, 'reviewProtectedAt'>,
  approverCount: number,
): boolean => reviewProtectedAt !== null && approverCount >= PAGE_APPROVERS_TO_PROTECT;

/** A page becomes protected once enough approvers have all accepted it, and stays so while they are its approvers. */
export const shouldProtectPage = (
  { reviewProtectedAt }: Pick<PageReviewSubject, 'reviewProtectedAt'>,
  approvers: readonly PageApprover[],
): boolean =>
  approvers.length >= PAGE_APPROVERS_TO_PROTECT && (reviewProtectedAt !== null || haveAllAccepted(approvers));

export const resolvePageReviewStatus = (
  verifiedAt: Date | null,
  approvers: readonly PageApprover[],
): PageReviewStatus => {
  if (approvers.length === 0) return PAGE_REVIEW_STATUS.none;
  if (verifiedAt !== null) return PAGE_REVIEW_STATUS.verified;
  return approvers.some((approver) => approver.decision === PAGE_REVIEW_DECISION.rejected)
    ? PAGE_REVIEW_STATUS.rejected
    : PAGE_REVIEW_STATUS.pending;
};
