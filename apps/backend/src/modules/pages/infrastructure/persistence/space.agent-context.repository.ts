import { Injectable } from '@nestjs/common';
import type { UserRole } from '@neuma/shared';
import { findAccessibleSpaceId } from '../../../../common/infrastructure/persistence/space.visibility.filter';
import { PrismaService } from '../../../../prisma/prisma.service';
import type { SpaceAgentContext, StoredSpaceAgentContext } from '../../types/space.agent-context.types';

@Injectable()
export class SpaceAgentContextRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAccessibleId(spaceId: string, workspaceId: string, userId: string, role: UserRole): Promise<string | null> {
    return findAccessibleSpaceId(this.prisma.models, spaceId, workspaceId, userId, role);
  }

  /** Unfiltered on purpose: whoever may write a page must be held to the rules of its space. */
  async read(spaceId: string, workspaceId: string): Promise<null | StoredSpaceAgentContext> {
    const space = await this.prisma.models.Space.select('name', 'agentRules', 'agentGuideIds')
      .where({ id: spaceId, workspaceId })
      .first();
    if (space === null) return null;
    return { agentRules: space.agentRules, guideIds: [...space.agentGuideIds], name: space.name };
  }

  async save(spaceId: string, { agentRules, guideIds }: Partial<SpaceAgentContext>): Promise<void> {
    await this.prisma.models.Space.where({ id: spaceId }).updateFirst({
      ...(guideIds === undefined ? {} : { agentGuideIds: [...guideIds] }),
      ...(agentRules === undefined ? {} : { agentRules }),
    });
  }
}
