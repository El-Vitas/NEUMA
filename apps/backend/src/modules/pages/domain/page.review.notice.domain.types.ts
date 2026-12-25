import type { NotificationKind, PageReviewEventKind } from '@neuma/shared';

export interface ReviewNotice {
  readonly actorId: string;
  readonly blockId: string;
  readonly kind: NotificationKind;
  readonly note?: string;
  readonly recipientId: string;
}

export interface PageApproverChange {
  readonly actorId: string;
  /** The seal itself is being taken off by hand, which frees the page along with its approvers. */
  readonly isSealRemoval: boolean;
  readonly nextIds: readonly string[];
  readonly pageId: string;
  readonly previousIds: readonly string[];
  readonly requestedById: null | string;
  readonly tokenId: null | string;
}

export interface PageReviewEventRecord {
  readonly actorId: string;
  readonly approverIds: readonly string[];
  readonly kind: PageReviewEventKind;
  readonly pageId: string;
  readonly tokenId: null | string;
}

export interface PageReviewTrail {
  readonly event: null | PageReviewEventRecord;
  readonly notices: readonly ReviewNotice[];
}
