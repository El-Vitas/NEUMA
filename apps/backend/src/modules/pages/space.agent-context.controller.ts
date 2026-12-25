import { Body, Controller, Get, Param, Put, UseGuards } from '@nestjs/common';
import { User } from '../../common/infrastructure/decorators/user.decorator';
import { JwtAuthGuard } from '../../common/infrastructure/guards/jwt.auth.guard';
import { WorkspaceContextService } from '../../common/infrastructure/persistence/workspace-context.service';
import type { TokenPayload } from '../../common/types/auth.types';
import { SaveSpaceAgentContextDto } from './dto/space.agent-context.dto';
import { SpaceAgentContextService } from './space.agent-context.service';

@Controller('spaces/:spaceId/agent-context')
export class SpaceAgentContextController {
  constructor(
    private readonly contextService: SpaceAgentContextService,
    private readonly workspaceContextService: WorkspaceContextService,
  ) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async read(@Param('spaceId') spaceId: string, @User('payload') payload: TokenPayload) {
    const workspace = await this.workspaceContextService.resolveForUser(payload.sub, payload.role);
    const result = await this.contextService.read(spaceId, workspace.id, payload.sub, payload.role);
    if (result.isFail()) {
      throw result.getError();
    }
    return result.getValue();
  }

  @Put()
  @UseGuards(JwtAuthGuard)
  async save(
    @Param('spaceId') spaceId: string,
    @Body() dto: SaveSpaceAgentContextDto,
    @User('payload') payload: TokenPayload,
  ) {
    const workspace = await this.workspaceContextService.resolveForUser(payload.sub, payload.role);
    const result = await this.contextService.save(
      spaceId,
      { agentRules: dto.agentRules ?? null, guideIds: dto.guideIds },
      workspace.id,
      payload.sub,
      payload.role,
    );
    if (result.isFail()) {
      throw result.getError();
    }
    return result.getValue();
  }
}
