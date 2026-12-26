import { Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { IntervalScheduler } from '../../../../common/infrastructure/schedulers/interval.scheduler';
import { PAGE_EXPIRY_NOTICE_INTERVAL_MS } from '../../constants/page.review.constants';
import { PageReviewRepository } from '../persistence/page.review.repository';

/** Tells whoever answers for a page that its seal ran out. Started by the HTTP server only, like the other timers. */
@Injectable()
export class PageVerificationExpiryScheduler extends IntervalScheduler {
  protected readonly intervalMs = PAGE_EXPIRY_NOTICE_INTERVAL_MS;

  constructor(
    private readonly reviews: PageReviewRepository,
    private readonly logger: PinoLogger,
  ) {
    super();
  }

  override async runOnce(): Promise<void> {
    try {
      const now = new Date();
      for (const pageId of await this.reviews.listUnnoticedExpiries(now)) {
        await this.notice(pageId, now);
      }
    } catch (error) {
      this.logger.error({ err: error }, 'the expired verifications could not be listed');
    }
  }

  /** One page that keeps failing must not leave those after it without their notice. */
  private async notice(pageId: string, now: Date): Promise<void> {
    try {
      await this.reviews.noticeExpiry(pageId, now);
    } catch (error) {
      this.logger.error({ err: error, pageId }, 'the notice of an expired verification could not be sent');
    }
  }
}
