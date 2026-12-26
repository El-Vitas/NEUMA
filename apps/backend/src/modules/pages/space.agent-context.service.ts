import { Inject, Injectable } from '@nestjs/common';
import { AGENT_RULES_MAX_LENGTH, canManageWorkspace, Result, type UserRole } from '@neuma/shared';
import { PAGE_REPOSITORY } from './constants/pages.constants';
import { describeAttachableGuides } from './domain/page.agent-guide.domain';
import {
  PageAccessDeniedError,
  PageAgentGuideValidationError,
  PageAgentRulesValidationError,
} from './domain/page.error';
import { SpaceAgentContextRepository } from './infrastructure/persistence/space.agent-context.repository';
import type { PageRepositoryContract } from './types/page.types';
import type { SpaceAgentContext, SpaceAgentContextSaveFailure } from './types/space.agent-context.types';

@Injectable()
export class SpaceAgentContextService {
  constructor(
    private readonly contextRepository: SpaceAgentContextRepository,
    @Inject(PAGE_REPOSITORY) private readonly pageRepository: PageRepositoryContract,
  ) {}

  async read(
    spaceId: string,
    workspaceId: string,
    userId: string,
    role: UserRole,
  ): Promise<Result<SpaceAgentContext, PageAccessDeniedError>> {
    if (!(await this.canAdminister(spaceId, workspaceId, userId, role))) {
      return Result.fail(new PageAccessDeniedError());
    }
    const stored = await this.contextRepository.read(spaceId, workspaceId);
    return stored === null
      ? Result.fail(new PageAccessDeniedError())
      : Result.ok({ agentRules: stored.agentRules, guideIds: stored.guideIds });
  }

  /** Writes only what is given. */
  async save(
    spaceId: string,
    changes: Partial<SpaceAgentContext>,
    workspaceId: string,
    userId: string,
    role: UserRole,
  ): Promise<Result<SpaceAgentContext, SpaceAgentContextSaveFailure>> {
    if (!(await this.canAdminister(spaceId, workspaceId, userId, role))) {
      return Result.fail(new PageAccessDeniedError());
    }
    const text = changes.agentRules?.trim() ?? '';
    if (text.length > AGENT_RULES_MAX_LENGTH) {
      return Result.fail(new PageAgentRulesValidationError('The rules are too long'));
    }
    const guideIds = changes.guideIds === undefined ? undefined : [...new Set(changes.guideIds)];
    if (guideIds !== undefined) {
      const options = await this.pageRepository.listAgentGuides(workspaceId, userId, role);
      // One already chosen stays acceptable even when this person is no longer offered it.
      const stored = await this.contextRepository.read(spaceId, workspaceId);
      const known = new Set([...options.map((option) => option.id), ...(stored?.guideIds ?? [])]);
      if (guideIds.some((guideId) => !known.has(guideId))) {
        return Result.fail(new PageAgentGuideValidationError(describeAttachableGuides(options, spaceId)));
      }
    }
    await this.contextRepository.save(spaceId, {
      ...(changes.agentRules === undefined ? {} : { agentRules: text === '' ? null : text }),
      ...(guideIds === undefined ? {} : { guideIds }),
    });
    return this.read(spaceId, workspaceId, userId, role);
  }

  private async canAdminister(spaceId: string, workspaceId: string, userId: string, role: UserRole): Promise<boolean> {
    if (!canManageWorkspace(role)) return false;
    return (await this.contextRepository.findAccessibleId(spaceId, workspaceId, userId, role)) !== null;
  }
}
