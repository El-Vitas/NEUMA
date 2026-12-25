import type { PageReviewDecision, UserRole } from '@neuma/shared';

export interface PageReviewViewer {
  readonly role: UserRole;
  /** Set when the request comes through an access token, so it shows that an agent acted. */
  readonly tokenId?: string;
  readonly userId: string;
  readonly workspaceId: string;
}

export interface PageRevisionBlock {
  readonly children: readonly string[];
  readonly format: unknown;
  readonly id: string;
  readonly properties: unknown;
  readonly type: string;
}

export interface PageReviewSubject {
  readonly createdById: string;
  readonly id: string;
  /** Protection outlasts the seal: a page waiting for new approvers, or rejected, still only changes by proposal. */
  readonly reviewProtectedAt: Date | null;
  readonly spaceOwnerId: null | string;
  readonly verificationExpiresAt: Date | null;
  readonly verifiedAt: Date | null;
}

export interface StoredPageApprover {
  readonly acceptedRevision: null | string;
  readonly decidedAt: Date | null;
  readonly decidedByTokenId: null | string;
  readonly decision: PageReviewDecision;
  readonly name: string;
  readonly userId: string;
}
