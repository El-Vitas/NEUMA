import { Injectable } from '@nestjs/common';
import type { NeumaTransaction } from '@neuma/db';
import {
  BLOCK_TYPE,
  NOTIFICATION_KIND,
  PAGE_REVIEW_DECISION,
  type PageReviewEvent,
  type UserRole,
} from '@neuma/shared';
import { PrismaService } from '../../../../prisma/prisma.service';
import {
  PAGE_APPROVER_UNDECIDED,
  PAGE_EXPIRY_NOTICE_BATCH,
  PAGE_REVIEW_HISTORY_MAX,
} from '../../constants/page.review.constants';
import type { PageReviewSubject, PageRevisionBlock, StoredPageApprover } from '../../domain/page.review.domain.types';
import { listNotices } from '../../domain/page.review.notice.domain';
import type { PageReviewTrail, ReviewNotice } from '../../domain/page.review.notice.domain.types';
import type { PageApproverList, PageDecisionRecord, PageVerificationAsk } from '../../types/page.review.types';
import { PageReviewNoticeWriter } from './page.review.notice.writer';

@Injectable()
export class PageReviewRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notices: PageReviewNoticeWriter,
  ) {}

  async readSubject(pageId: string, workspaceId: string): Promise<null | PageReviewSubject> {
    const { Block, Space } = this.prisma.models;
    const page = await Block.select(
      'id',
      'spaceId',
      'createdById',
      'reviewProtectedAt',
      'verifiedAt',
      'verificationExpiresAt',
    )
      .where({ id: pageId, type: BLOCK_TYPE.page })
      .first();
    if (page === null) return null;
    const space = await Space.select('ownerId').where({ id: page.spaceId, workspaceId }).first();
    if (space === null) return null;
    return {
      createdById: page.createdById,
      id: page.id,
      reviewProtectedAt: page.reviewProtectedAt,
      spaceOwnerId: space.ownerId,
      verificationExpiresAt: page.verificationExpiresAt,
      verifiedAt: page.verifiedAt,
    };
  }

  /** The page and what it holds, down to but not into its subpages. Unfiltered: the text is one for everybody. */
  async readPageBlocks(pageId: string): Promise<readonly PageRevisionBlock[]> {
    const { columns } = this.prisma.tables.Block;
    const rows = await this.prisma.runner.query(
      this.prisma.sql`
      WITH RECURSIVE "held" AS (
        SELECT "id", "type", "properties", "format", "children"
        FROM "Block"
        WHERE "id" = ${pageId}
        UNION
        SELECT "child"."id", "child"."type", "child"."properties", "child"."format", "child"."children"
        FROM "Block" AS "child"
        INNER JOIN "held" ON "child"."id" = ANY("held"."children")
        WHERE "child"."alive" AND "child"."type" <> ${BLOCK_TYPE.page}
      )
      SELECT "id", "type", "properties", "format", to_jsonb("children") AS "children"
      FROM "held"
    `
        .returnsRow({
          children: 'pg/jsonb@1',
          format: columns.format,
          id: columns.id,
          properties: columns.properties,
          type: columns.type,
        })
        .build(),
    );
    return rows.map((row) => ({
      children: Array.isArray(row.children) ? row.children.filter((child) => typeof child === 'string') : [],
      format: row.format,
      id: row.id,
      properties: row.properties,
      type: row.type,
    }));
  }

  async readAsk(pageId: string): Promise<null | PageVerificationAsk> {
    return this.prisma.models.PageVerificationRequest.select('expiresAt', 'requestedById').where({ pageId }).first();
  }

  async readApprovers(pageId: string): Promise<readonly StoredPageApprover[]> {
    const rows = await this.prisma.models.PageReviewer.select(
      'userId',
      'decision',
      'acceptedRevision',
      'decidedAt',
      'decidedByTokenId',
    )
      .where({ pageId })
      .include('user', (user) => user.select('name'))
      .orderBy((reviewer) => reviewer.createdAt.asc())
      .all();
    return rows.map(({ user, ...row }) => ({ ...row, name: user?.name ?? '' }));
  }

  async readPeople(
    userIds: readonly string[],
    workspaceId: string,
  ): Promise<readonly { id: string; role: UserRole }[]> {
    if (userIds.length === 0) return [];
    return this.prisma.models.User.select('id', 'role')
      .where({ isActive: true })
      .where((user) => user.id.in([...userIds]))
      .where((user) => user.workspaceMemberships.some({ workspaceId }))
      .all();
  }

  /** Keeps the decisions of those who stay, unless the page is being asked about again. */
  async saveApprovers(
    pageId: string,
    { approverIds, ask, isAskedAgain }: PageApproverList,
    trail: PageReviewTrail,
  ): Promise<void> {
    await this.prisma.transaction(async (transaction) => {
      await this.leaveTrail(trail, transaction);
      const { PageReviewer, PageVerificationRequest } = this.prisma.modelsFor(transaction);
      const current = await PageReviewer.select('userId', 'decision').where({ pageId }).all();
      for (const row of current.filter((entry) => !approverIds.includes(entry.userId))) {
        await PageReviewer.where({ pageId, userId: row.userId }).deleteFirst();
      }
      const known = new Set(current.map((row) => row.userId));
      for (const userId of approverIds.filter((id) => !known.has(id))) {
        await PageReviewer.create({ pageId, userId });
      }
      for (const row of current) {
        if (!approverIds.includes(row.userId)) continue;
        if (!isAskedAgain && row.decision !== PAGE_REVIEW_DECISION.rejected) continue;
        await PageReviewer.where({ pageId, userId: row.userId }).updateFirst(PAGE_APPROVER_UNDECIDED);
      }
      await PageVerificationRequest.where({ pageId }).deleteAll();
      if (approverIds.length > 0) await PageVerificationRequest.create({ ...ask, pageId });
    });
  }

  async recordDecision(
    pageId: string,
    { acceptedRevision, decision, tokenId, userId }: PageDecisionRecord,
    notices: readonly ReviewNotice[],
  ): Promise<void> {
    await this.prisma.transaction(async (transaction) => {
      await this.prisma.modelsFor(transaction).PageReviewer.where({ pageId, userId }).updateFirst({
        acceptedRevision,
        decidedAt: new Date(),
        decidedByTokenId: tokenId,
        decision,
      });
      await this.notices.tell(notices, transaction);
    });
  }

  async clearApprovers(pageId: string, trail: PageReviewTrail): Promise<void> {
    await this.prisma.transaction(async (transaction) => {
      await this.leaveTrail(trail, transaction);
      const { Block, PageReviewer, PageVerificationRequest } = this.prisma.modelsFor(transaction);
      await PageReviewer.where({ pageId }).deleteAll();
      await PageVerificationRequest.where({ pageId }).deleteAll();
      await Block.where({ id: pageId }).updateFirst({ reviewProtectedAt: null });
    });
  }

  async setProtection(pageId: string, isProtected: boolean): Promise<void> {
    await this.prisma.models.Block.where({ id: pageId }).updateFirst({
      reviewProtectedAt: isProtected ? new Date() : null,
    });
  }

  /** Newest first, with the names of who acted and of the approvers the page was left with. */
  async readEvents(pageId: string): Promise<readonly PageReviewEvent[]> {
    const { PageReviewEvent: events, User } = this.prisma.models;
    const rows = await events
      .where({ pageId })
      .include('actor', (actor) => actor.select('name'))
      .orderBy([(event) => event.createdAt.desc(), (event) => event.id.desc()])
      .limit(PAGE_REVIEW_HISTORY_MAX)
      .all();
    const approverIds = [...new Set(rows.flatMap((row) => row.approverIds))];
    const approvers =
      approverIds.length === 0
        ? []
        : await User.select('id', 'name')
            .where((user) => user.id.in(approverIds))
            .all();
    const names = new Map(approvers.map((user) => [user.id, user.name]));
    return rows.map((row) => ({
      actorName: row.actor?.name ?? '',
      approverNames: row.approverIds.map((id) => names.get(id) ?? ''),
      createdAt: row.createdAt.toISOString(),
      id: row.id,
      isByAgent: row.tokenId !== null,
      kind: row.kind,
    }));
  }

  /** Pages whose seal ran out and whose approvers have not been told yet. */
  async listUnnoticedExpiries(now: Date): Promise<readonly string[]> {
    const rows = await this.prisma.models.Block.select('id')
      .where((block) => block.verificationExpiresAt.lt(now))
      .where((block) => block.verificationRequests.some((ask) => ask.expiryNoticedAt.isNull()))
      .limit(PAGE_EXPIRY_NOTICE_BATCH)
      .all();
    return rows.map((row) => row.id);
  }

  /** Claims the page first, so of two runs at once only one tells. */
  async noticeExpiry(pageId: string, now: Date): Promise<void> {
    await this.prisma.transaction(async (transaction) => {
      const { Block, PageReviewer, PageVerificationRequest } = this.prisma.modelsFor(transaction);
      // Verified again since it was listed: the next expiry still has to be told.
      const stillExpired = await Block.select('id')
        .where({ id: pageId })
        .where((block) => block.verificationExpiresAt.lt(now))
        .first();
      if (stillExpired === null) return;
      const claimed = await PageVerificationRequest.where({ pageId })
        .where((ask) => ask.expiryNoticedAt.isNull())
        .updateFirst({ expiryNoticedAt: now });
      if (claimed === null) return;
      const approvers = await PageReviewer.select('userId').where({ pageId }).all();
      await this.notices.tell(
        listNotices([...approvers.map((approver) => approver.userId), claimed.requestedById], {
          actorId: claimed.requestedById,
          blockId: pageId,
          kind: NOTIFICATION_KIND.verificationExpired,
        }),
        transaction,
      );
    });
  }

  private async leaveTrail({ event, notices }: PageReviewTrail, transaction: NeumaTransaction): Promise<void> {
    if (event !== null) {
      await this.prisma
        .modelsFor(transaction)
        .PageReviewEvent.create({ ...event, approverIds: [...event.approverIds] });
    }
    await this.notices.tell(notices, transaction);
  }
}
