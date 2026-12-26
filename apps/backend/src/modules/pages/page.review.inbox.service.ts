import { Injectable } from '@nestjs/common';
import {
  MILLISECONDS_IN_A_DAY,
  PAGE_REVIEW_DECISION,
  PAGE_REVIEW_STATUS,
  REVIEW_OVERDUE_DAYS,
  REVIEW_PENDING_KIND,
  type ReviewPendingItem,
  USER_ROLE,
} from '@neuma/shared';
import { REVIEW_PENDING_CONCURRENCY } from './constants/page.review.constants';
import type { PageReviewViewer } from './domain/page.review.domain.types';
import { PageReviewInboxRepository } from './infrastructure/persistence/page.review.inbox.repository';
import { PageProposalScopeReader } from './page.proposal.scope';
import { PageReviewService } from './page.review.service';
import type { PendingEntry } from './types/page.review.types';

const isOverdue = (since: Date, now: Date): boolean =>
  now.getTime() - since.getTime() > REVIEW_OVERDUE_DAYS * MILLISECONDS_IN_A_DAY;

const groupByPage = (entries: readonly PendingEntry[]): readonly (readonly PendingEntry[])[] => {
  const pages = new Map<string, PendingEntry[]>();
  for (const entry of entries) pages.set(entry.pageId, [...(pages.get(entry.pageId) ?? []), entry]);
  return [...pages.values()];
};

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
    const pages = groupByPage(await this.listEntries(viewer.userId, now));
    const items: ReviewPendingItem[] = [];
    for (let start = 0; start < pages.length; start += REVIEW_PENDING_CONCURRENCY) {
      const batch = pages.slice(start, start + REVIEW_PENDING_CONCURRENCY);
      const described = await Promise.all(batch.map((entries) => this.describePage(entries, viewer, now)));
      items.push(...described.flat());
    }
    return items.toSorted((first, second) => first.since.localeCompare(second.since));
  }

  readNoticesEnabled({ userId }: PageReviewViewer): Promise<boolean> {
    return this.inbox.readNoticesEnabled(userId);
  }

  async setNoticesEnabled({ userId }: PageReviewViewer, isEnabled: boolean): Promise<void> {
    await this.inbox.saveNoticesEnabled(userId, isEnabled);
  }

  private async listEntries(userId: string, now: Date): Promise<readonly PendingEntry[]> {
    const [unanswered, returned, unsealed] = await Promise.all([
      this.inbox.listUnanswered(userId),
      this.inbox.listReturned(userId),
      this.inbox.listUnsealed(userId, now),
    ]);
    return [
      ...unanswered.map(({ id, ...rest }) => ({ ...rest, kind: REVIEW_PENDING_KIND.proposal, proposalId: id })),
      ...returned.map(({ id, ...rest }) => ({ ...rest, kind: REVIEW_PENDING_KIND.changes, proposalId: id })),
      ...unsealed.map(({ askedAt, pageId }) => ({
        kind: REVIEW_PENDING_KIND.verification,
        label: '',
        pageId,
        proposalId: null,
        since: askedAt,
      })),
    ];
  }

  /** The entries of one page, which is read once however many there are. */
  private async describePage(
    entries: readonly PendingEntry[],
    viewer: PageReviewViewer,
    now: Date,
  ): Promise<readonly ReviewPendingItem[]> {
    const pageId = entries[0]?.pageId;
    if (pageId === undefined) return [];
    const scope = await this.scopes.read(pageId, viewer);
    if (scope === null) return [];
    const isAwaited = entries.some((entry) => entry.proposalId === null) && (await this.isAwaited(pageId, viewer));
    return entries
      .filter((entry) => entry.proposalId !== null || isAwaited)
      .map(({ kind, label, proposalId, since }) => ({
        isOverdue: isOverdue(since, now),
        kind,
        label,
        pageId,
        pageTitle: scope.current.title,
        proposalId,
        since: since.toISOString(),
        spaceId: scope.spaceId,
      }));
  }

  /** Whether the page still waits for this person's answer about its text. */
  private async isAwaited(pageId: string, viewer: PageReviewViewer): Promise<boolean> {
    const review = await this.reviews.read(pageId, viewer);
    if (review.isFail() || review.getValue().status === PAGE_REVIEW_STATUS.rejected) return false;
    const own = review.getValue().approvers.find((approver) => approver.userId === viewer.userId);
    return own?.decision === PAGE_REVIEW_DECISION.pending;
  }
}
