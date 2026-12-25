import type { PageReviewEvent, Result, ReviewPendingItem } from '@neuma/shared';
import type { z } from 'zod';
import type { DomainError } from '../../../common/domain/domain.error';
import type { listReviewsInputSchema, listReviewsOutputSchema } from '../schemas/mcp.reviews.schemas';
import type { McpPageReviewViewer } from './mcp.page-review.types';

export type McpListReviewsInput = z.infer<typeof listReviewsInputSchema>;

export type McpListReviewsOutput = z.infer<typeof listReviewsOutputSchema>;

/** The same services as the portal, so each person sees the same list in both. */
export interface McpReviewInbox {
  readonly listPending: (viewer: McpPageReviewViewer) => Promise<readonly ReviewPendingItem[]>;
  readonly readHistory: (
    pageId: string,
    viewer: McpPageReviewViewer,
  ) => Promise<Result<readonly PageReviewEvent[], DomainError>>;
  readonly readNoticesEnabled: (viewer: McpPageReviewViewer) => Promise<boolean>;
  readonly setNoticesEnabled: (viewer: McpPageReviewViewer, isEnabled: boolean) => Promise<void>;
}
