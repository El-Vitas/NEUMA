import { Module } from '@nestjs/common';
import { BlockAccessRepository } from '../../common/infrastructure/persistence/block-access.repository';
import { NotificationWriter } from '../../common/infrastructure/persistence/notification.writer';
import { WorkspaceContextService } from '../../common/infrastructure/persistence/workspace-context.service';
import { WorkspaceMemberRepository } from '../../common/infrastructure/persistence/workspace-member.repository';
import { BlocksModule } from '../blocks/blocks.module';
import { SearchModule } from '../search/search.module';
import {
  PAGE_ATTACHMENTS_CLEANUP_REPOSITORY,
  PAGE_OUTLINE_REPOSITORY,
  PAGE_PURGE_REPOSITORY,
  PAGE_QUERY_CLOCK,
  PAGE_REPOSITORY,
  PAGE_SCHEMA_REPOSITORY,
  PAGE_TREE_REPOSITORY,
  PAGE_VERSION_CLOCK,
  PAGE_VERSION_RETENTION_REPOSITORY,
} from './constants/pages.constants';
import { systemPageQueryClock } from './infrastructure/adapters/page-query.clock';
import { PageBlockReader } from './infrastructure/persistence/page.block.reader';
import { PageBlockWriter } from './infrastructure/persistence/page.block.writer';
import { PageProposalRepository } from './infrastructure/persistence/page.proposal.repository';
import { PagePurgeRepository } from './infrastructure/persistence/page.purge.repository';
import { PageRepository } from './infrastructure/persistence/page.repository';
import { PageReviewInboxRepository } from './infrastructure/persistence/page.review.inbox.repository';
import { PageReviewLock } from './infrastructure/persistence/page.review.lock';
import { PageReviewNoticeWriter } from './infrastructure/persistence/page.review.notice.writer';
import { PageReviewRepository } from './infrastructure/persistence/page.review.repository';
import { PageSummaryReader } from './infrastructure/persistence/page.summary.reader';
import { PageTemplateRepository } from './infrastructure/persistence/page.template.repository';
import { PageVersionRepository } from './infrastructure/persistence/page.version.repository';
import { PageVersionRetentionRepository } from './infrastructure/persistence/page.version-retention.repository';
import { PageAttachmentsCleanupRepository } from './infrastructure/persistence/page-attachments.cleanup.repository';
import { PageChangesRepository } from './infrastructure/persistence/page-changes.repository';
import { PageComputedRepository } from './infrastructure/persistence/page-computed.repository';
import { PageOutlineRepository } from './infrastructure/persistence/page-outline.repository';
import { PageQueryRepository } from './infrastructure/persistence/page-query.repository';
import { PageSchemaRepository } from './infrastructure/persistence/page-schema.repository';
import { PageTreeRepository } from './infrastructure/persistence/page-tree.repository';
import { SpaceAgentContextRepository } from './infrastructure/persistence/space.agent-context.repository';
import { PageRetentionScheduler } from './infrastructure/schedulers/page.retention.scheduler';
import { PageVerificationExpiryScheduler } from './infrastructure/schedulers/page.verification-expiry.scheduler';
import { systemPageVersionClock } from './infrastructure/schedulers/page.version.clock';
import { PageVersionScheduler } from './infrastructure/schedulers/page.version.scheduler';
import { PageAssignedController } from './page.assigned.controller';
import { PageCollectionsController } from './page.collections.controller';
import { PageDestinationsController } from './page.destinations.controller';
import { PageLocationController } from './page.location.controller';
import { PageMoveDestinationsService } from './page.move-destinations.service';
import { PageOutlineService } from './page.outline.service';
import { PageProposalController } from './page.proposal.controller';
import { PageProposalScopeReader } from './page.proposal.scope';
import { PageProposalService } from './page.proposal.service';
import { PageReviewController } from './page.review.controller';
import { PageReviewInboxController } from './page.review.inbox.controller';
import { PageReviewInboxService } from './page.review.inbox.service';
import { PageReviewService } from './page.review.service';
import { PageTrashController } from './page.trash.controller';
import { PageVersionsController } from './page.versions.controller';
import { PageChangesService } from './page-changes.service';
import { PageComputedService } from './page-computed.service';
import { PageComputedPreviewService } from './page-computed-preview.service';
import { PageLookupController } from './page-lookup.controller';
import { PageQueryController } from './page-query.controller';
import { PageQueryService } from './page-query.service';
import { PageRowComputedService } from './page-row-computed.service';
import { PageSchemaController } from './page-schema.controller';
import { PageSchemaService } from './page-schema.service';
import { PageTemplateController } from './page-template.controller';
import { PageTemplateService } from './page-template.service';
import { PageTreeController } from './page-tree.controller';
import { PageTreeService } from './page-tree.service';
import { PageViewOperationsController } from './page-view-operations.controller';
import { PageViewOperationsService } from './page-view-operations.service';
import { PagesBatchController } from './pages.batch.controller';
import { PagesController } from './pages.controller';
import { PagesService } from './pages.service';
import { SpaceAgentContextController } from './space.agent-context.controller';
import { SpaceAgentContextService } from './space.agent-context.service';

@Module({
  controllers: [
    PageTreeController,
    PageLookupController,
    PagesController,
    PagesBatchController,
    PageSchemaController,
    PageQueryController,
    PageViewOperationsController,
    PageCollectionsController,
    PageTrashController,
    PageDestinationsController,
    PageLocationController,
    PageAssignedController,
    PageVersionsController,
    PageTemplateController,
    SpaceAgentContextController,
    PageReviewController,
    PageReviewInboxController,
    PageProposalController,
  ],
  exports: [
    PagesService,
    PageReviewService,
    PageReviewInboxService,
    PageProposalService,
    PageVerificationExpiryScheduler,
    SpaceAgentContextService,
    PageTemplateService,
    PageSchemaService,
    PageQueryService,
    PageChangesService,
    PageComputedPreviewService,
    PageViewOperationsService,
    PageOutlineService,
    PageRetentionScheduler,
  ],
  imports: [BlocksModule, SearchModule],
  providers: [
    PageMoveDestinationsService,
    { provide: PAGE_ATTACHMENTS_CLEANUP_REPOSITORY, useClass: PageAttachmentsCleanupRepository },
    { provide: PAGE_OUTLINE_REPOSITORY, useClass: PageOutlineRepository },
    PageOutlineService,
    { provide: PAGE_TREE_REPOSITORY, useClass: PageTreeRepository },
    PageTreeService,
    PageBlockReader,
    PageBlockWriter,
    PageSummaryReader,
    PageVersionRepository,
    PagePurgeRepository,
    { provide: PAGE_PURGE_REPOSITORY, useExisting: PagePurgeRepository },
    PageVersionRetentionRepository,
    { provide: PAGE_VERSION_RETENTION_REPOSITORY, useExisting: PageVersionRetentionRepository },
    PageRetentionScheduler,
    { provide: PAGE_VERSION_CLOCK, useValue: systemPageVersionClock },
    PageVersionScheduler,
    { provide: PAGE_REPOSITORY, useClass: PageRepository },
    { provide: PAGE_SCHEMA_REPOSITORY, useClass: PageSchemaRepository },
    PageQueryRepository,
    PageChangesRepository,
    PageComputedRepository,
    PageComputedService,
    PageComputedPreviewService,
    PageRowComputedService,
    PageTemplateRepository,
    PageTemplateService,
    { provide: PAGE_QUERY_CLOCK, useValue: systemPageQueryClock },
    PageQueryService,
    PageChangesService,
    PageViewOperationsService,
    PagesService,
    PageSchemaService,
    SpaceAgentContextRepository,
    SpaceAgentContextService,
    BlockAccessRepository,
    PageReviewRepository,
    PageReviewLock,
    PageReviewService,
    PageReviewNoticeWriter,
    NotificationWriter,
    PageReviewInboxRepository,
    PageReviewInboxService,
    PageVerificationExpiryScheduler,
    PageProposalRepository,
    PageProposalScopeReader,
    PageProposalService,
    WorkspaceContextService,
    WorkspaceMemberRepository,
  ],
})
export class PagesModule {}
