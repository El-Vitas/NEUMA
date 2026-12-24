import { PAGE_REVIEW_DECISION, PAGE_REVIEW_STATUS, type PageReview } from '@neuma/shared';
import type { McpPageReviewViewer, McpReviewPageOutput } from '../types/mcp.page-review.types';
import type { McpCall, McpServerDependencies } from '../types/mcp.types';

export const readMcpReviewViewer = (call: McpCall): McpPageReviewViewer => ({
  role: call.principal.role,
  tokenId: call.principal.tokenId,
  userId: call.principal.userId,
  workspaceId: call.workspace.id,
});

export const describeMcpPageReview = (pageId: string, review: PageReview): McpReviewPageOutput => ({
  approvers: review.approvers.map((approver) => ({
    byAgent: approver.isByAgent,
    decision: approver.decision,
    id: approver.userId,
    name: approver.name,
  })),
  isProtected: review.isProtected,
  page: pageId,
  revision: review.revision,
  status: review.status,
});

const nameAll = (approvers: PageReview['approvers']): string =>
  approvers.map((approver) => `${approver.name}${approver.isByAgent ? ' (through an agent)' : ''}`).join(', ');

export const readMcpApprovalState = async (
  dependencies: Pick<McpServerDependencies, 'reviews'>,
  call: McpCall,
  pageId: string,
): Promise<{ approval?: string }> => {
  // A page in the trash is fetched too, and has nothing left to approve.
  const review = await dependencies.reviews.read(pageId, readMcpReviewViewer(call));
  const approval = review.isOk() ? formatMcpPageReview(review.getValue()) : '';
  return approval === '' ? {} : { approval };
};

/** One line saying who still has to answer, or nothing for a page without approvers. */
export const formatMcpPageReview = ({ approvers, revision, status }: PageReview): string => {
  const waiting = approvers.filter((approver) => approver.decision === PAGE_REVIEW_DECISION.pending);
  const refusing = approvers.filter((approver) => approver.decision === PAGE_REVIEW_DECISION.rejected);
  switch (status) {
    case PAGE_REVIEW_STATUS.pending:
      return `Waiting for approval from ${nameAll(waiting)} (revision ${revision}).`;
    case PAGE_REVIEW_STATUS.rejected:
      return `Rejected by ${nameAll(refusing)} (revision ${revision}).`;
    case PAGE_REVIEW_STATUS.verified:
      return `Approvers: ${nameAll(approvers)}.`;
    default:
      return '';
  }
};
