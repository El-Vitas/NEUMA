import { Inject, Injectable } from '@nestjs/common';
import { readStoredPageContent, USER_ROLE } from '@neuma/shared';
import { PAGE_REPOSITORY } from './constants/pages.constants';
import type { PageReviewViewer } from './domain/page.review.domain.types';
import { PageReviewService } from './page.review.service';
import { proposalValuesSchema } from './schemas/page.proposal.schemas';
import type { ProposalScope } from './types/page.proposal.types';
import type { PageRepositoryContract } from './types/page.types';

/**
 * What proposals need to know of a page before anything: what it says, who answers for it and what this person may
 * do. Null for whoever cannot read the whole page, because a proposal shows its text.
 */
@Injectable()
export class PageProposalScopeReader {
  constructor(
    private readonly reviews: PageReviewService,
    @Inject(PAGE_REPOSITORY) private readonly pageRepository: PageRepositoryContract,
  ) {}

  async read(pageId: string, { role, userId, workspaceId }: PageReviewViewer): Promise<null | ProposalScope> {
    if (role === USER_ROLE.CLIENT) return null;
    const standing = await this.reviews.readStanding(pageId, { role, userId, workspaceId });
    if (standing === null) return null;
    const page = await this.pageRepository.getAccessible(pageId, workspaceId, userId, role);
    const content = page === null ? null : readStoredPageContent(page.content);
    if (page === null || content === null) return null;
    const editable = await this.pageRepository.getEditable(pageId, workspaceId, userId, role);
    return {
      ...standing,
      canWrite: editable !== null,
      current: { content, title: page.title, values: proposalValuesSchema.parse(page.propertyValues ?? {}) },
      isLocked: page.lockedAt !== null,
      spaceId: page.spaceId,
    };
  }
}
