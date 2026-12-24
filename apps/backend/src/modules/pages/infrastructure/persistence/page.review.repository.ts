import { Injectable } from '@nestjs/common';
import { BLOCK_TYPE, PAGE_REVIEW_DECISION, type UserRole } from '@neuma/shared';
import { PrismaService } from '../../../../prisma/prisma.service';
import { PAGE_APPROVER_UNDECIDED } from '../../constants/page.review.constants';
import type { PageReviewSubject, PageRevisionBlock, StoredPageApprover } from '../../domain/page.review.domain.types';
import type { PageApproverList, PageDecisionRecord, PageVerificationAsk } from '../../types/page.review.types';

@Injectable()
export class PageReviewRepository {
  constructor(private readonly prisma: PrismaService) {}

  async readSubject(pageId: string, workspaceId: string): Promise<null | PageReviewSubject> {
    const { Block, Space } = this.prisma.models;
    const page = await Block.select('id', 'spaceId', 'createdById', 'verifiedAt', 'verificationExpiresAt')
      .where({ id: pageId, type: BLOCK_TYPE.page })
      .first();
    if (page === null) return null;
    const space = await Space.select('ownerId').where({ id: page.spaceId, workspaceId }).first();
    if (space === null) return null;
    return {
      createdById: page.createdById,
      id: page.id,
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
  async saveApprovers(pageId: string, { approverIds, ask, isAskedAgain }: PageApproverList): Promise<void> {
    await this.prisma.transaction(async (transaction) => {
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
  ): Promise<void> {
    await this.prisma.models.PageReviewer.where({ pageId, userId }).updateFirst({
      acceptedRevision,
      decidedAt: new Date(),
      decidedByTokenId: tokenId,
      decision,
    });
  }

  async clearApprovers(pageId: string): Promise<void> {
    await this.prisma.transaction(async (transaction) => {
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
}
