import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from '@nestjs/common';
import type { Result } from '@neuma/shared';
import { User } from '../../common/infrastructure/decorators/user.decorator';
import { BlockWriteThrottlerGuard } from '../../common/infrastructure/guards/block-write-throttler.guard';
import { JwtAuthGuard } from '../../common/infrastructure/guards/jwt.auth.guard';
import { WorkspaceContextService } from '../../common/infrastructure/persistence/workspace-context.service';
import type { TokenPayload } from '../../common/types/auth.types';
import type { PageReviewViewer } from './domain/page.review.domain.types';
import {
  AnswerPageProposalDto,
  ApplyPageProposalDto,
  RemarkPageProposalDto,
  WritePageProposalDto,
} from './dto/page.proposal.dto';
import { PageProposalService } from './page.proposal.service';
import type { PageProposalFailure } from './types/page.proposal.types';

const unwrap = <Value>(result: Result<Value, PageProposalFailure>): Value => {
  if (result.isFail()) throw result.getError();
  return result.getValue();
};

@Controller('pages/:pageId/proposals')
@UseGuards(JwtAuthGuard, BlockWriteThrottlerGuard)
export class PageProposalController {
  constructor(
    private readonly proposalService: PageProposalService,
    private readonly workspaceContextService: WorkspaceContextService,
  ) {}

  @Get()
  async list(@Param('pageId') pageId: string, @User('payload') payload: TokenPayload) {
    return unwrap(await this.proposalService.list(pageId, await this.viewerOf(payload)));
  }

  @Get(':proposalId')
  async read(
    @Param('pageId') pageId: string,
    @Param('proposalId') proposalId: string,
    @User('payload') payload: TokenPayload,
  ) {
    return unwrap(await this.proposalService.read(pageId, proposalId, await this.viewerOf(payload)));
  }

  @Post()
  async write(
    @Param('pageId') pageId: string,
    @Body() dto: WritePageProposalDto,
    @User('payload') payload: TokenPayload,
  ) {
    return unwrap(await this.proposalService.write(pageId, dto, await this.viewerOf(payload)));
  }

  @Patch(':proposalId')
  async revise(
    @Param('pageId') pageId: string,
    @Param('proposalId') proposalId: string,
    @Body() dto: WritePageProposalDto,
    @User('payload') payload: TokenPayload,
  ) {
    return unwrap(await this.proposalService.revise(pageId, proposalId, dto, await this.viewerOf(payload)));
  }

  @Delete(':proposalId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async discard(
    @Param('pageId') pageId: string,
    @Param('proposalId') proposalId: string,
    @User('payload') payload: TokenPayload,
  ) {
    unwrap(await this.proposalService.discard(pageId, proposalId, await this.viewerOf(payload)));
  }

  @Post(':proposalId/send')
  async send(
    @Param('pageId') pageId: string,
    @Param('proposalId') proposalId: string,
    @User('payload') payload: TokenPayload,
  ) {
    return unwrap(await this.proposalService.send(pageId, proposalId, await this.viewerOf(payload)));
  }

  @Post(':proposalId/decision')
  async answer(
    @Param('pageId') pageId: string,
    @Param('proposalId') proposalId: string,
    @Body() dto: AnswerPageProposalDto,
    @User('payload') payload: TokenPayload,
  ) {
    const input = { comment: dto.comment ?? '', decision: dto.decision, revision: dto.revision };
    return unwrap(await this.proposalService.answer(pageId, proposalId, input, await this.viewerOf(payload)));
  }

  @Post(':proposalId/comments')
  async remark(
    @Param('pageId') pageId: string,
    @Param('proposalId') proposalId: string,
    @Body() dto: RemarkPageProposalDto,
    @User('payload') payload: TokenPayload,
  ) {
    const input = { blockId: dto.blockId ?? null, body: dto.body, parentId: dto.parentId ?? null };
    return unwrap(await this.proposalService.remark(pageId, proposalId, input, await this.viewerOf(payload)));
  }

  @Post(':proposalId/rebase')
  async rebase(
    @Param('pageId') pageId: string,
    @Param('proposalId') proposalId: string,
    @User('payload') payload: TokenPayload,
  ) {
    return unwrap(await this.proposalService.rebase(pageId, proposalId, await this.viewerOf(payload)));
  }

  @Post(':proposalId/apply')
  async apply(
    @Param('pageId') pageId: string,
    @Param('proposalId') proposalId: string,
    @Body() dto: ApplyPageProposalDto,
    @User('payload') payload: TokenPayload,
  ) {
    return unwrap(await this.proposalService.apply(pageId, proposalId, dto.revision, await this.viewerOf(payload)));
  }

  private async viewerOf(payload: TokenPayload): Promise<PageReviewViewer> {
    const workspace = await this.workspaceContextService.resolveForUser(payload.sub, payload.role);
    return { role: payload.role, userId: payload.sub, workspaceId: workspace.id };
  }
}
