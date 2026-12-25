import { Injectable } from '@nestjs/common';
import type { NeumaTransaction } from '@neuma/db';
import { NotificationWriter } from '../../../../common/infrastructure/persistence/notification.writer';
import { PrismaService } from '../../../../prisma/prisma.service';
import type { ReviewNotice } from '../../domain/page.review.notice.domain.types';

/** The notices about reviews, which a person can turn off without losing what is waiting for them. */
@Injectable()
export class PageReviewNoticeWriter {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationWriter: NotificationWriter,
  ) {}

  /** Inside the transaction of what they tell, so nobody is told of something that did not happen. */
  async tell(notices: readonly ReviewNotice[], transaction: NeumaTransaction): Promise<void> {
    if (notices.length === 0) return;
    const { User } = this.prisma.modelsFor(transaction);
    const listening = await User.select('id')
      .where({ reviewNoticesOff: false })
      .where((user) => user.id.in(notices.map((notice) => notice.recipientId)))
      .all();
    const listeningIds = new Set(listening.map((user) => user.id));
    await this.notificationWriter.createMany(
      notices
        .filter((notice) => listeningIds.has(notice.recipientId))
        // An empty note keeps the inbox from repeating the title of the page as if it were words said.
        .map((notice) => ({ ...notice, commentId: null, discussionId: null, note: notice.note ?? '' })),
      transaction,
    );
  }
}
