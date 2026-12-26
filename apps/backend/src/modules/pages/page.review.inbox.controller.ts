import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { User } from '../../common/infrastructure/decorators/user.decorator';
import { JwtAuthGuard } from '../../common/infrastructure/guards/jwt.auth.guard';
import { WorkspaceContextService } from '../../common/infrastructure/persistence/workspace-context.service';
import type { TokenPayload } from '../../common/types/auth.types';
import type { PageReviewViewer } from './domain/page.review.domain.types';
import { SetReviewNoticesDto } from './dto/page.review.notices.dto';
import { PageReviewInboxService } from './page.review.inbox.service';
import { resolvePageReviewViewer } from './utils/page.review.viewer.utils';

@Controller('reviews')
@UseGuards(JwtAuthGuard)
export class PageReviewInboxController {
  constructor(
    private readonly inboxService: PageReviewInboxService,
    private readonly workspaceContextService: WorkspaceContextService,
  ) {}

  @Get('pending')
  async listPending(@User('payload') payload: TokenPayload) {
    return { items: await this.inboxService.listPending(await this.viewerOf(payload)) };
  }

  @Get('notices')
  async readNotices(@User('payload') payload: TokenPayload) {
    return { enabled: await this.inboxService.readNoticesEnabled(await this.viewerOf(payload)) };
  }

  @Put('notices')
  async setNotices(@Body() dto: SetReviewNoticesDto, @User('payload') payload: TokenPayload) {
    await this.inboxService.setNoticesEnabled(await this.viewerOf(payload), dto.enabled);
    return { enabled: dto.enabled };
  }

  private viewerOf(payload: TokenPayload): Promise<PageReviewViewer> {
    return resolvePageReviewViewer(this.workspaceContextService, payload);
  }
}
