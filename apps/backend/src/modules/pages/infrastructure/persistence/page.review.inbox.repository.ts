import { Injectable } from '@nestjs/common';
import { PAGE_PROPOSAL_STATUS, PAGE_REVIEW_DECISION } from '@neuma/shared';
import { PrismaService } from '../../../../prisma/prisma.service';
import { REVIEW_PENDING_MAX } from '../../constants/page.review.constants';
import type { PendingProposal, PendingVerification } from '../../types/page.review.types';

@Injectable()
export class PageReviewInboxRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Pages this person was asked about and has not rejected, with no seal or with one that ran out. The oldest first,
   * and filtered before the limit, so settled pages never push a waiting one out.
   */
  async listUnsealed(userId: string, now: Date): Promise<readonly PendingVerification[]> {
    const { PageReviewer } = this.prisma.tables;
    return this.prisma.runner.query(
      this.prisma.sql`
      SELECT "reviewer"."pageId", "reviewer"."createdAt" AS "askedAt"
      FROM "PageReviewer" AS "reviewer"
      INNER JOIN "Block" AS "page" ON "page"."id" = "reviewer"."pageId"
      WHERE "reviewer"."userId" = ${userId}
        AND "reviewer"."decision"::text <> ${PAGE_REVIEW_DECISION.rejected}
        AND "page"."alive"
        AND ("page"."verifiedAt" IS NULL OR "page"."verificationExpiresAt" < ${now.toISOString()}::timestamptz)
      ORDER BY "reviewer"."createdAt"
      LIMIT ${REVIEW_PENDING_MAX}
    `
        .returnsRow({ askedAt: PageReviewer.columns.createdAt, pageId: PageReviewer.columns.pageId })
        .build(),
    );
  }

  /** Proposals of others, sent and not answered by this person at their current revision, on pages they approve. */
  async listUnanswered(userId: string): Promise<readonly PendingProposal[]> {
    const { columns } = this.prisma.tables.PageProposal;
    return this.prisma.runner.query(
      this.prisma.sql`
      SELECT "proposal"."id", "proposal"."label", "proposal"."pageId",
        COALESCE("proposal"."sentAt", "proposal"."createdAt") AS "since"
      FROM "PageProposal" AS "proposal"
      INNER JOIN "PageReviewer" AS "reviewer"
        ON "reviewer"."pageId" = "proposal"."pageId" AND "reviewer"."userId" = ${userId}
      WHERE "proposal"."status"::text = ${PAGE_PROPOSAL_STATUS.open}
        AND "proposal"."authorId" <> ${userId}
        AND NOT EXISTS (
          SELECT 1 FROM "PageProposalReview" AS "answer"
          WHERE "answer"."proposalId" = "proposal"."id"
            AND "answer"."userId" = ${userId}
            AND "answer"."proposalRevision" = "proposal"."revision"
        )
      ORDER BY "since"
      LIMIT ${REVIEW_PENDING_MAX}
    `
        .returnsRow({ id: columns.id, label: columns.label, pageId: columns.pageId, since: columns.createdAt })
        .build(),
    );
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
