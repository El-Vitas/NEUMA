import { Body, Controller, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { User } from '../../common/infrastructure/decorators/user.decorator';
import { BlockWriteThrottlerGuard } from '../../common/infrastructure/guards/block-write-throttler.guard';
import { JwtAuthGuard } from '../../common/infrastructure/guards/jwt.auth.guard';
import { WorkspaceContextService } from '../../common/infrastructure/persistence/workspace-context.service';
import type { TokenPayload } from '../../common/types/auth.types';
import type { PageReviewViewer } from './domain/page.review.domain.types';
import { DecidePageApprovalDto, SetPageApproversDto } from './dto/page.review.dto';
import { PageReviewService } from './page.review.service';

@Controller('pages/:pageId/review')
@UseGuards(JwtAuthGuard, BlockWriteThrottlerGuard)
export class PageReviewController {
  constructor(
    private readonly reviewService: PageReviewService,
    private readonly workspaceContextService: WorkspaceContextService,
  ) {}

  @Get()
  async read(@Param('pageId') pageId: string, @User('payload') payload: TokenPayload) {
    const result = await this.reviewService.read(pageId, await this.viewerOf(payload));
    if (result.isFail()) throw result.getError();
    return result.getValue();
  }

  @Get('history')
  async readHistory(@Param('pageId') pageId: string, @User('payload') payload: TokenPayload) {
    const result = await this.reviewService.readHistory(pageId, await this.viewerOf(payload));
    if (result.isFail()) throw result.getError();
    return { events: result.getValue() };
  }

  @Put('approvers')
  async setApprovers(
    @Param('pageId') pageId: string,
    @Body() dto: SetPageApproversDto,
    @User('payload') payload: TokenPayload,
  ) {
    const expiresAt = dto.expiresAt === undefined || dto.expiresAt === null ? null : new Date(dto.expiresAt);
    const result = await this.reviewService.setApprovers(
      pageId,
      { acceptsForSelf: true, approverIds: dto.approverIds, expiresAt },
      await this.viewerOf(payload),
    );
    if (result.isFail()) throw result.getError();
    return result.getValue();
  }

  @Post('decision')
  async decide(
    @Param('pageId') pageId: string,
    @Body() dto: DecidePageApprovalDto,
    @User('payload') payload: TokenPayload,
  ) {
    const result = await this.reviewService.decide(pageId, dto, await this.viewerOf(payload));
    if (result.isFail()) throw result.getError();
    return result.getValue();
  }

  private async viewerOf(payload: TokenPayload): Promise<PageReviewViewer> {
    const workspace = await this.workspaceContextService.resolveForUser(payload.sub, payload.role);
    return { role: payload.role, userId: payload.sub, workspaceId: workspace.id };
  }
}
