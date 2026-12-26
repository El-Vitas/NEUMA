import { setTimeout as wait } from 'node:timers/promises';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service';
import { PAGE_REVIEW_LOCK } from '../../constants/page.review.constants';

/** One writer at a time for what decides a page's review: its approvers, their answers, its seal and proposals. */
@Injectable()
export class PageReviewLock {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Runs `work` as the only holder of the page, or not at all. A busy page is tried again instead of queued for,
   * so waiting callers hold no connection while the holder needs more of them. Null when it stayed busy.
   */
  async holding<Value>(pageId: string, work: () => Promise<Value>): Promise<null | { readonly value: Value }> {
    for (let attempt = 0; attempt < PAGE_REVIEW_LOCK.attempts; attempt += 1) {
      const held = await this.tryHolding(pageId, work);
      if (held !== null) return held;
      await wait(PAGE_REVIEW_LOCK.retryMilliseconds);
    }
    return null;
  }

  private async tryHolding<Value>(
    pageId: string,
    work: () => Promise<Value>,
  ): Promise<null | { readonly value: Value }> {
    const lockKey = PAGE_REVIEW_LOCK.prefix + pageId;
    return this.prisma.transaction(async (transaction) => {
      const rows = await transaction.query(
        this.prisma.sql`SELECT pg_try_advisory_xact_lock(hashtext(${lockKey})) AS "isHeld"`
          .returnsRow({ isHeld: 'pg/bool@1' })
          .build(),
      );
      return rows[0]?.isHeld === true ? { value: await work() } : null;
    });
  }
}
