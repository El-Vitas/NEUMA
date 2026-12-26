import type { AccessTokenPlace, PageReview, Result, UserRole } from '@neuma/shared';
import type { z } from 'zod';
import type { DomainError } from '../../../common/domain/domain.error';
import type { pageReviewOutputSchema, reviewPageInputSchema } from '../schemas/mcp.page-review.schemas';

export type McpReviewPageInput = z.infer<typeof reviewPageInputSchema>;

export type McpReviewPageOutput = z.infer<typeof pageReviewOutputSchema>;

export interface McpReviewedPage {
  readonly pageId: string;
  readonly place: AccessTokenPlace;
}

export interface McpPageReviewViewer {
  readonly role: UserRole;
  readonly tokenId: string;
  readonly userId: string;
  readonly workspaceId: string;
}

/** The same service as the portal, so the same rules apply. */
export interface McpPageReviews {
  readonly decide: (
    pageId: string,
    decision: { readonly accepted: boolean; readonly revision: string },
    viewer: McpPageReviewViewer,
  ) => Promise<Result<PageReview, DomainError>>;
  readonly read: (pageId: string, viewer: McpPageReviewViewer) => Promise<Result<PageReview, DomainError>>;
  readonly setApprovers: (
    pageId: string,
    request: {
      readonly acceptsForSelf: boolean;
      readonly approverIds: readonly string[];
      readonly expiresAt: Date | null;
      readonly mayRemoveApprovers?: boolean;
    },
    viewer: McpPageReviewViewer,
  ) => Promise<Result<PageReview, DomainError>>;
}
