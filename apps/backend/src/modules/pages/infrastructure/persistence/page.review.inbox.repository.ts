import { Injectable } from '@nestjs/common';
import { PAGE_PROPOSAL_STATUS, PAGE_REVIEW_DECISION } from '@neuma/shared';
import { PrismaService } from '../../../../prisma/prisma.service';
import { REVIEW_PENDING_MAX } from '../../constants/page.review.constants';
import type { PendingProposal, PendingVerification } from '../../types/page.review.types';

@Injectable()
export class PageReviewInboxRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listReviewedPageIds(userId: string): Promise<readonly string[]> {
    const rows = await this.prisma.models.PageReviewer.select('pageId')
      .where({ userId })
      .limit(REVIEW_PENDING_MAX)
      .all();
    return rows.map((row) => row.pageId);
  }

  /** Pages this person was asked about and has not rejected, with no seal or with one that ran out. */
  async listUnsealed(userId: string, now: Date): Promise<readonly PendingVerification[]> {
    const rows = await this.prisma.models.PageReviewer.select('pageId', 'createdAt')
      .where({ userId })
      .where((reviewer) => reviewer.decision.neq(PAGE_REVIEW_DECISION.rejected))
      .include('page', (page) => page.select('verifiedAt', 'verificationExpiresAt'))
      .limit(REVIEW_PENDING_MAX)
      .all();
    return rows
      .filter(({ page }) => {
        if (page === null) return false;
        return page.verifiedAt === null || (page.verificationExpiresAt !== null && page.verificationExpiresAt < now);
      })
      .map((row) => ({ askedAt: row.createdAt, pageId: row.pageId }));
  }

  /** Proposals of others, sent and not answered by this person at their current revision. */
  async listUnanswered(userId: string, pageIds: readonly string[]): Promise<readonly PendingProposal[]> {
    if (pageIds.length === 0) return [];
    const rows = await this.prisma.models.PageProposal.where({ status: PAGE_PROPOSAL_STATUS.open })
      .where((proposal) => proposal.pageId.in([...pageIds]))
      .where((proposal) => proposal.authorId.neq(userId))
      .include('reviews', (reviews) => reviews.select('proposalRevision').where({ userId }))
      .orderBy((proposal) => proposal.createdAt.asc())
      .limit(REVIEW_PENDING_MAX)
      .all();
    return rows
      .filter((row) => !row.reviews.some((review) => review.proposalRevision === row.revision))
      .map((row) => ({ id: row.id, label: row.label, pageId: row.pageId, since: row.sentAt ?? row.createdAt }));
  }

  /** The person's own proposals that came back asking for changes. */
  async listReturned(authorId: string): Promise<readonly PendingProposal[]> {
    const rows = await this.prisma.models.PageProposal.where({
      authorId,
      status: PAGE_PROPOSAL_STATUS.changesRequested,
    })
      .orderBy((proposal) => proposal.createdAt.asc())
      .limit(REVIEW_PENDING_MAX)
      .all();
    return rows.map((row) => ({
      id: row.id,
      label: row.label,
      pageId: row.pageId,
      since: row.sentAt ?? row.createdAt,
    }));
  }

  async readNoticesEnabled(userId: string): Promise<boolean> {
    const user = await this.prisma.models.User.select('reviewNoticesOff').where({ id: userId }).first();
    return user?.reviewNoticesOff !== true;
  }

  async saveNoticesEnabled(userId: string, isEnabled: boolean): Promise<void> {
    await this.prisma.models.User.where({ id: userId }).updateFirst({ reviewNoticesOff: !isEnabled });
  }
}
