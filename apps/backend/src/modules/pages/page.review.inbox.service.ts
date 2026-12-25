import { Injectable } from '@nestjs/common';
import {
  PAGE_REVIEW_DECISION,
  PAGE_REVIEW_STATUS,
  REVIEW_OVERDUE_DAYS,
  REVIEW_PENDING_KIND,
  type ReviewPendingItem,
  type ReviewPendingKind,
  USER_ROLE,
} from '@neuma/shared';
import { MILLISECONDS_PER_DAY } from './constants/page.review.constants';
import type { PageReviewViewer } from './domain/page.review.domain.types';
import { PageReviewInboxRepository } from './infrastructure/persistence/page.review.inbox.repository';
import { PageProposalScopeReader } from './page.proposal.scope';
import { PageReviewService } from './page.review.service';
import type { PendingProposal, PendingVerification } from './types/page.review.types';

const isOverdue = (since: Date, now: Date): boolean =>
  now.getTime() - since.getTime() > REVIEW_OVERDUE_DAYS * MILLISECONDS_PER_DAY;

/** What is waiting for one person across every page, judged by what they can read at the time of asking. */
@Injectable()
export class PageReviewInboxService {
  constructor(
    private readonly inbox: PageReviewInboxRepository,
    private readonly scopes: PageProposalScopeReader,
    private readonly reviews: PageReviewService,
  ) {}

  async listPending(viewer: PageReviewViewer): Promise<readonly ReviewPendingItem[]> {
    if (viewer.role === USER_ROLE.CLIENT) return [];
    const now = new Date();
    const pageIds = await this.inbox.listReviewedPageIds(viewer.userId);
    const [unanswered, returned, unsealed] = await Promise.all([
      this.inbox.listUnanswered(viewer.userId, pageIds),
      this.inbox.listReturned(viewer.userId),
      this.inbox.listUnsealed(viewer.userId, now),
    ]);
    const items = await Promise.all([
      ...unanswered.map((proposal) => this.describeProposal(proposal, REVIEW_PENDING_KIND.proposal, viewer, now)),
      ...returned.map((proposal) => this.describeProposal(proposal, REVIEW_PENDING_KIND.changes, viewer, now)),
      ...unsealed.map((verification) => this.describeVerification(verification, viewer, now)),
    ]);
    return items
      .filter((item): item is ReviewPendingItem => item !== null)
      .toSorted((first, second) => first.since.localeCompare(second.since));
  }

  readNoticesEnabled({ userId }: PageReviewViewer): Promise<boolean> {
    return this.inbox.readNoticesEnabled(userId);
  }

  async setNoticesEnabled({ userId }: PageReviewViewer, isEnabled: boolean): Promise<void> {
    await this.inbox.saveNoticesEnabled(userId, isEnabled);
  }

  private async describeProposal(
    { id, label, pageId, since }: PendingProposal,
    kind: ReviewPendingKind,
    viewer: PageReviewViewer,
    now: Date,
  ): Promise<null | ReviewPendingItem> {
    const scope = await this.scopes.read(pageId, viewer);
    if (scope === null) return null;
    return {
      isOverdue: isOverdue(since, now),
      kind,
      label,
      pageId,
      pageTitle: scope.current.title,
      proposalId: id,
      since: since.toISOString(),
      spaceId: scope.spaceId,
    };
  }

  private async describeVerification(
    { askedAt, pageId }: PendingVerification,
    viewer: PageReviewViewer,
    now: Date,
  ): Promise<null | ReviewPendingItem> {
    const review = await this.reviews.read(pageId, viewer);
    if (review.isFail() || review.getValue().status === PAGE_REVIEW_STATUS.rejected) return null;
    const own = review.getValue().approvers.find((approver) => approver.userId === viewer.userId);
    const scope = own?.decision === PAGE_REVIEW_DECISION.pending ? await this.scopes.read(pageId, viewer) : null;
    if (scope === null) return null;
    return {
      isOverdue: isOverdue(askedAt, now),
      kind: REVIEW_PENDING_KIND.verification,
      label: '',
      pageId,
      pageTitle: scope.current.title,
      proposalId: null,
      since: askedAt.toISOString(),
      spaceId: scope.spaceId,
    };
  }
}
