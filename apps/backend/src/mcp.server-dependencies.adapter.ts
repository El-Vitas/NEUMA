import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Result } from '@neuma/shared';
import { PinoLogger } from 'nestjs-pino';
import { BLOCK_WRITER } from './common/constants/block-writer.constants';
import { PORTAL_URL_KEY } from './common/constants/env.constants';
import type { DomainError } from './common/domain/domain.error';
import { AccessTokenPlaceRepository } from './common/infrastructure/persistence/access-token-place.repository';
import { WorkspaceMemberRepository } from './common/infrastructure/persistence/workspace-member.repository';
import type { BlockWriter } from './common/types/block-writer.types';
import { CommentsService } from './modules/comments/comments.service';
import { FilesService } from './modules/files/files.service';
import { LinksService } from './modules/links/links.service';
import { MCP_PRINCIPAL_RESOLVER } from './modules/mcp/constants/mcp.constants';
import { McpDrawingValidatorAdapter } from './modules/mcp/infrastructure/adapters/mcp.drawing.validator';
import { McpActionRepository } from './modules/mcp/infrastructure/persistence/mcp.action.repository';
import { createMcpObserver } from './modules/mcp/lib/mcp.observer.lib';
import type { McpCollectionService, McpRefusal, McpRowWriter } from './modules/mcp/types/mcp.collections.types';
import type { McpDiscussions } from './modules/mcp/types/mcp.discussions.types';
import type { McpPageManager } from './modules/mcp/types/mcp.page-management.types';
import type { McpSpaceAgentContext } from './modules/mcp/types/mcp.space-context.types';
import type { McpTemplateService } from './modules/mcp/types/mcp.templates.types';
import type { McpFileUploader, McpPrincipalResolver, McpServerDependencies } from './modules/mcp/types/mcp.types';
import { PageContentService } from './modules/pages/page.content.service';
import { PageOutlineService } from './modules/pages/page.outline.service';
import { PageProposalService } from './modules/pages/page.proposal.service';
import { PageReviewInboxService } from './modules/pages/page.review.inbox.service';
import { PageReviewService } from './modules/pages/page.review.service';
import { PageChangesService } from './modules/pages/page-changes.service';
import { PageComputedPreviewService } from './modules/pages/page-computed-preview.service';
import { PageQueryService } from './modules/pages/page-query.service';
import { PageSchemaService } from './modules/pages/page-schema.service';
import { PageTemplateService } from './modules/pages/page-template.service';
import { PageViewOperationsService } from './modules/pages/page-view-operations.service';
import { PagesService } from './modules/pages/pages.service';
import { SpaceAgentContextService } from './modules/pages/space.agent-context.service';
import { SearchService } from './modules/search/search.service';
import { SpacesService } from './modules/spaces/spaces.service';
import { WorkspacesService } from './modules/workspaces/workspaces.service';

const toMcpResult = <Value>(result: Result<Value, DomainError>): Result<Value, McpRefusal> =>
  result.isFail()
    ? Result.fail({ code: result.getError().code, details: result.getError().message })
    : Result.ok(result.getValue());

/** Reuses the portal's services so agent actions go through the same rules as a person's. */
@Injectable()
export class McpServerDependenciesAdapter {
  constructor(
    private readonly actionLog: McpActionRepository,
    private readonly drawings: McpDrawingValidatorAdapter,
    @Inject(BLOCK_WRITER) private readonly blockWriter: BlockWriter,
    private readonly pagesService: PagesService,
    private readonly collections: PageSchemaService,
    private readonly queryService: PageQueryService,
    private readonly changesService: PageChangesService,
    private readonly computedPreview: PageComputedPreviewService,
    private readonly viewOperations: PageViewOperationsService,
    private readonly templateService: PageTemplateService,
    private readonly commentsService: CommentsService,
    private readonly content: PageContentService,
    private readonly filesService: FilesService,
    private readonly outline: PageOutlineService,
    private readonly backlinks: LinksService,
    private readonly people: WorkspaceMemberRepository,
    private readonly placeReader: AccessTokenPlaceRepository,
    @Inject(MCP_PRINCIPAL_RESOLVER) private readonly principalResolver: McpPrincipalResolver,
    private readonly searchService: SearchService,
    private readonly spacesService: SpacesService,
    private readonly spaceContextService: SpaceAgentContextService,
    private readonly reviewService: PageReviewService,
    private readonly reviewInboxService: PageReviewInboxService,
    private readonly proposalService: PageProposalService,
    private readonly workspacesService: WorkspacesService,
    private readonly configService: ConfigService,
    private readonly logger: PinoLogger,
  ) {}

  build(): McpServerDependencies {
    return {
      actionLog: this.actionLog,
      backlinks: this.backlinks,
      collections: this.buildCollections(),
      content: this.content,
      discussions: this.buildDiscussions(),
      drawings: this.drawings,
      files: this.buildFileUploader(),
      observer: createMcpObserver(this.logger),
      outline: this.outline,
      pages: this.buildPageManager(),
      pagesService: this.pagesService,
      people: this.people,
      placeReader: this.placeReader,
      portalUrl: this.configService.getOrThrow<string>(PORTAL_URL_KEY),
      principalResolver: this.principalResolver,
      proposals: {
        answer: (pageId, proposalId, answer, viewer) => this.proposalService.answer(pageId, proposalId, answer, viewer),
        apply: (pageId, proposalId, revision, viewer) =>
          this.proposalService.apply(pageId, proposalId, revision, viewer),
        discard: (pageId, proposalId, viewer) => this.proposalService.discard(pageId, proposalId, viewer),
        list: (pageId, viewer) => this.proposalService.list(pageId, viewer),
        read: (pageId, proposalId, viewer) => this.proposalService.read(pageId, proposalId, viewer),
        rebase: (pageId, proposalId, viewer) => this.proposalService.rebase(pageId, proposalId, viewer),
        remark: (pageId, proposalId, remark, viewer) => this.proposalService.remark(pageId, proposalId, remark, viewer),
        revise: (pageId, proposalId, draft, viewer) => this.proposalService.revise(pageId, proposalId, draft, viewer),
        send: (pageId, proposalId, viewer) => this.proposalService.send(pageId, proposalId, viewer),
        write: (pageId, draft, viewer) => this.proposalService.write(pageId, draft, viewer),
      },
      reviewInbox: {
        listPending: (viewer) => this.reviewInboxService.listPending(viewer),
        readHistory: (pageId, viewer) => this.reviewService.readHistory(pageId, viewer),
        readNoticesEnabled: (viewer) => this.reviewInboxService.readNoticesEnabled(viewer),
        setNoticesEnabled: (viewer, isEnabled) => this.reviewInboxService.setNoticesEnabled(viewer, isEnabled),
      },
      reviews: {
        decide: (pageId, decision, viewer) => this.reviewService.decide(pageId, decision, viewer),
        read: (pageId, viewer) => this.reviewService.read(pageId, viewer),
        setApprovers: (pageId, request, viewer) => this.reviewService.setApprovers(pageId, request, viewer),
      },
      rows: this.buildRowWriter(),
      searchService: this.searchService,
      spaceContext: this.buildSpaceContext(),
      spacesService: this.spacesService,
      templates: this.buildTemplates(),
      workspacesService: this.workspacesService,
    };
  }

  private buildSpaceContext(): McpSpaceAgentContext {
    const { spaceContextService } = this;
    return {
      read: async (spaceId, workspaceId, userId, role) =>
        toMcpResult(await spaceContextService.read(spaceId, workspaceId, userId, role)),
      save: async (spaceId, context, workspaceId, userId, role) =>
        toMcpResult(await spaceContextService.save(spaceId, context, workspaceId, userId, role)),
    };
  }

  /** A template is saved with the rights the person who owns the token has on the collection. */
  private buildTemplates(): McpTemplateService {
    const { templateService } = this;
    return {
      create: async ({ change, collectionId, ...actor }) =>
        toMcpResult(await templateService.create(collectionId, change, actor)),
      list: async ({ collectionId, ...actor }) => toMcpResult(await templateService.list(collectionId, actor)),
      remove: async ({ collectionId, templateId, ...actor }) =>
        toMcpResult(await templateService.delete(collectionId, templateId, actor)),
      update: async ({ change, collectionId, templateId, ...actor }) =>
        toMcpResult(await templateService.update(collectionId, templateId, change, actor)),
    };
  }

  /** The portal's upload, so an agent's file is held to the same size, type, name and page access as a person's. */
  private buildFileUploader(): McpFileUploader {
    const { filesService } = this;
    return {
      upload: async (input) => {
        const stored = toMcpResult(await filesService.create(input));
        if (stored.isFail()) return Result.fail(stored.getError());
        const { id, mimeType, originalFilename, size } = stored.getValue();
        return Result.ok({ id, mimeType, originalFilename, size });
      },
    };
  }

  /** A relation asks for its way back only when it is being added; the columns already there never do. */
  private buildCollections(): McpCollectionService {
    const { changesService, collections, queryService, viewOperations } = this;
    return {
      applyViewOperations: async (input) => toMcpResult(await viewOperations.apply(input)),
      moveRow: async (input) => toMcpResult(await viewOperations.moveRow(input)),
      defineSchema: ({ properties, ...input }) =>
        collections.defineSchema({
          ...input,
          properties: properties.map((column) => ({ ...column, twoWay: column.twoWay === true })),
        }),
      getSchema: (pageId, workspaceId, userId, role) => collections.getSchema(pageId, workspaceId, userId, role),
      previewComputed: async (input) => {
        const previewed = await this.computedPreview.run(input);
        return previewed.isFail() ? Result.fail(previewed.getError()) : Result.ok(previewed.getValue());
      },
      queryCollection: async (input) => {
        const answered = toMcpResult(await queryService.run(input));
        if (answered.isFail()) return Result.fail(answered.getError());
        const { attachedFiles, changesCursor, reducers, rows } = answered.getValue();
        return Result.ok({ attachedFiles, changesCursor, reducers, rows });
      },
      readChanges: async (input) => toMcpResult(await changesService.read(input)),
      rewriteOption: (input) => collections.rewriteOption(input),
    };
  }

  /** Agents supply no mutation id, so each change generates its own. */
  private buildPageManager(): McpPageManager {
    const { pagesService } = this;
    return {
      duplicate: ({ includeChildren, pageId, role, title, userId, workspaceId }) =>
        pagesService.duplicate(pageId, includeChildren, title, userId, workspaceId, role),
      listTrashed: async ({ role, search, spaceId, userId, workspaceId }) =>
        (await pagesService.listTrashed(workspaceId, userId, role, spaceId, search, null)).items,
      move: ({ pageId, parentId, role, spaceId, userId, workspaceId }) =>
        pagesService.move({
          expectedVersion: null,
          mutationId: randomUUID(),
          pageId,
          parentId,
          role,
          targetSpaceId: spaceId,
          userId,
          workspaceId,
        }),
      previewTrashCascade: ({ pageId, role, userId, workspaceId }) =>
        pagesService.previewTrashCascade(pageId, workspaceId, userId, role),
      rename: ({ pageId, role, title, userId, workspaceId }) =>
        pagesService.rename(pageId, title, userId, workspaceId, role),
      restore: ({ includeChildren, pageId, role, userId, workspaceId }) =>
        pagesService.restore(pageId, userId, workspaceId, randomUUID(), role, includeChildren),
      setAgentGuide: ({ pageId, role, summary, userId, workspaceId }) =>
        pagesService.setAgentGuide(pageId, summary, userId, workspaceId, role),
      setAgentGuides: ({ guideIds, pageId, role, scope, userId, workspaceId }) =>
        pagesService.setAgentGuides(pageId, { guideIds: [...guideIds], scope }, userId, workspaceId, role),
      setLocked: ({ locked, pageId, role, userId, workspaceId }) =>
        pagesService.setLocked(pageId, locked, userId, workspaceId, role),
      setOwner: ({ ownerId, pageId, role, userId, workspaceId }) =>
        pagesService.setOwner(pageId, ownerId, userId, workspaceId, role),
      setVerification: ({ expiresAt, pageId, role, userId, verified, workspaceId }) =>
        this.reviewService.setVerification(pageId, verified, expiresAt, { role, userId, workspaceId }),
      trash: ({ pageId, role, userId, workspaceId }) =>
        pagesService.trash(pageId, userId, workspaceId, randomUUID(), role),
      updateCover: ({ cover, pageId, role, userId, workspaceId }) =>
        pagesService.updateCover(pageId, cover, userId, workspaceId, role),
      updateIcon: ({ icon, pageId, role, userId, workspaceId }) =>
        pagesService.updateIcon(pageId, icon, userId, workspaceId, role),
    };
  }

  /** A refusal keeps the code of the domain error and its message as detail, which the tools word for the agent. */
  private buildDiscussions(): McpDiscussions {
    const { commentsService } = this;
    return {
      getDiscussion: async (viewer, discussionId) =>
        toMcpResult(await commentsService.getDiscussion(viewer, discussionId)),
      listPageDiscussions: async (viewer, pageId, request) =>
        toMcpResult(await commentsService.listPageDiscussions(viewer, pageId, request)),
      locateComment: async (viewer, commentId) => toMcpResult(await commentsService.locateComment(viewer, commentId)),
      openDiscussion: async (viewer, blockId, input) =>
        toMcpResult(await commentsService.openDiscussion(viewer, blockId, input)),
      removeComment: async (viewer, commentId) => toMcpResult(await commentsService.remove(viewer, commentId)),
      reply: async (viewer, discussionId, body) => toMcpResult(await commentsService.reply(viewer, discussionId, body)),
    };
  }

  private buildRowWriter(): McpRowWriter {
    const { pagesService } = this;
    return {
      changeRelations: async ({ changes, role, rowId, spaceId, userId, workspaceId }) => {
        const response = await this.blockWriter.applyTrusted(
          [
            {
              id: randomUUID(),
              operations: changes.map((change) => ({
                args: { property: change.propertyKey, targetId: change.targetId },
                command: change.kind === 'ADD' ? 'addRelation' : 'removeRelation',
                path: [],
                pointer: { id: rowId, table: 'block' },
              })),
              spaceId,
            },
          ],
          { role, userId, workspaceId },
        );
        const failure = response.transactions
          .map((outcome) => ('error' in outcome ? outcome.error : null))
          .find(Boolean);
        return failure === undefined || failure === null
          ? Result.ok(true)
          : Result.fail({ code: failure.code, details: failure.message });
      },
      create: (input) => pagesService.create({ ...input, createdById: input.userId }, input.role),
      rename: (pageId, title, userId, workspaceId, role) =>
        pagesService.rename(pageId, title, userId, workspaceId, role),
      updateProperties: (input) => pagesService.updateProperties(input),
    };
  }
}
