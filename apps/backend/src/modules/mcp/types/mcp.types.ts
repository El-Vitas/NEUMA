import type { McpServer } from '@modelcontextprotocol/server';
import type { AgentActionOutcome } from '@neuma/db';
import type {
  AccessTokenPermission,
  AccessTokenPlace,
  AgentRulesScope,
  PageContent,
  PageDocumentNodeShape,
  PageFormulaCellError,
  PageLifecycle,
  PagePropertyValues,
  Result,
  SpaceVisibility,
  UserRole,
} from '@neuma/shared';
import type { z } from 'zod';
import type { AccessTokenPlaceReader, AccessTokenPrincipal } from '../../../common/types/access-token.types';
import type { PageBlockSearchReader, SearchReader, SearchTokenScope } from '../../../common/types/search.types';
import type { MCP_CALL_OUTCOMES, MCP_REFUSAL_REASONS } from '../constants/mcp.constants';
import type { mcpAgentRuleRevisionSchema } from '../schemas/mcp.common.schemas';
import type {
  fetchInputSchema,
  fetchOutputSchema,
  listPagesInputSchema,
  listPagesOutputSchema,
  mcpAgentGuideIndexSchema,
  mcpAgentRuleIndexSchema,
  mcpAgentRuleSchema,
  searchInputSchema,
  searchOutputSchema,
} from '../schemas/mcp.schemas';
import type {
  McpCollectionService,
  McpCollectionShape,
  McpNameLister,
  McpRefusal,
  McpRowWriter,
  McpSchemaColumn,
} from './mcp.collections.types';
import type { McpDiscussions } from './mcp.discussions.types';
import type { McpPageManager } from './mcp.page-management.types';
import type { McpPageProposals } from './mcp.page-proposal.types';
import type { McpPageReviews } from './mcp.page-review.types';
import type { McpContentEditor, McpDrawingValidator } from './mcp.pages.types';
import type { McpReviewInbox } from './mcp.reviews.types';
import type { McpSpaceAgentContext } from './mcp.space-context.types';
import type { McpTemplateService } from './mcp.templates.types';

export type McpSearchInput = z.infer<typeof searchInputSchema>;
export type McpSearchOutput = z.infer<typeof searchOutputSchema>;
export type McpFetchOutput = z.infer<typeof fetchOutputSchema>;
export type McpFetchInput = z.infer<typeof fetchInputSchema>;
export type McpAgentRuleIndex = z.infer<typeof mcpAgentRuleIndexSchema>;
export type McpAgentRule = z.infer<typeof mcpAgentRuleSchema>;
export type McpAgentGuideIndex = z.infer<typeof mcpAgentGuideIndexSchema>;
export interface McpAgentGuide extends Omit<McpAgentGuideIndex, 'version'> {
  readonly revision: string;
}
export type McpAgentRuleRevision = z.infer<typeof mcpAgentRuleRevisionSchema>;
export type McpFetchedAgentRule = McpAgentRule | McpAgentRuleIndex;
export type McpAgentRuleTarget = { readonly pageId: string } | { readonly spaceId: string };
export interface McpAgentRuleListing {
  readonly moreRules: number;
  readonly rules: readonly McpAgentRule[];
}
export type McpFetchedPage = McpFetchOutput['page'];
export type McpFetchedBlock = NonNullable<McpFetchOutput['block']>;
export type McpFetchedProperty = NonNullable<McpFetchedPage['properties']>[number];
export type McpPageState = NonNullable<McpFetchedPage['state']>;
export type McpListPagesInput = z.infer<typeof listPagesInputSchema>;
export type McpListPagesOutput = z.infer<typeof listPagesOutputSchema>;

/** The formulas and rollups of a row that could not be computed, by column key. */
export type McpComputedErrors = Readonly<Record<string, PageFormulaCellError>>;

export interface McpRowProperty extends McpSchemaColumn {
  /** A formula or rollup that could not be computed for this row. */
  readonly error?: { readonly code: string; readonly message: string };
  readonly people?: McpPerson[];
  /** On a relation: the rows it points to that the reader may open. */
  readonly related?: { readonly id: string; readonly title: string }[];
  /** On a computed number: how a person reads it (rounded to the column's format); `value` keeps the raw number. */
  readonly text?: string;
  readonly value: boolean | number | string[] | string | null;
}

export type McpRowDescriber = (row: {
  readonly computedErrors?: Readonly<Record<string, PageFormulaCellError>> | undefined;
  readonly id: string;
  readonly propertyValues: PagePropertyValues | null;
  readonly title: string;
}) => McpRowProperty[];

export interface McpHeldBlock {
  readonly holder: PageDocumentNodeShape | null;
  readonly node: PageDocumentNodeShape;
}

export interface McpPagePart {
  readonly nextStart: number | null;
  readonly nodes: readonly unknown[];
}

export interface McpActionEntry {
  readonly blockIds: readonly string[];
  readonly detail: Readonly<Record<string, string | number | boolean | readonly string[] | null>>;
  readonly pageId: string | null;
  readonly requestId: string | null;
  readonly tokenId: string;
  readonly tool: string;
  readonly userId: string;
  readonly workspaceId: string;
}

export type McpActionRequest = Pick<McpActionEntry, 'blockIds' | 'detail' | 'pageId' | 'tool'>;

export type McpActionDependencies = Pick<McpServerDependencies, 'actionLog' | 'observer'>;

/** Recorded even if the write never happens. */
export interface McpAttempt {
  readonly requestId?: string | undefined;
  readonly target: string | null;
  readonly tool: string;
}

export interface McpLiveRequest {
  readonly actionId: string;
  readonly isDone: boolean;
  readonly pageId: string | null;
  readonly startedAt: Date;
  /** The same id used by another tool is not a retry. */
  readonly tool: string;
}

/** `createdPageIdOf` names a created page so the recorded action attaches to it. */
export type McpWriteRecorder = <TResult>(
  request: McpActionRequest,
  write: () => Promise<TResult>,
  createdPageIdOf?: (result: TResult) => string,
) => Promise<TResult>;

export interface McpWriteSession {
  readonly call: McpCall;
  readonly record: McpWriteRecorder;
}

export type McpActionClosing = Exclude<AgentActionOutcome, 'PENDING'>;

/** The action opens before the write and closes with its result. */
export interface McpActionLog {
  readonly finish: (actionId: string, outcome: McpActionClosing, createdPageId?: string) => Promise<void>;
  readonly findLiveRequest: (tokenId: string, requestId: string) => Promise<McpLiveRequest | null>;
  /** Fails with McpRequestTakenError if the same token and request id was recorded first. */
  readonly start: (entry: McpActionEntry) => Promise<string>;
}

export interface McpCall {
  readonly principal: McpPrincipal;
  /** Resolves the pages the token reaches, which walks the subtree under each page rule: asked once, on demand. */
  readonly readOutlineViewer: () => Promise<McpOutlineViewer>;
  readonly viewer: McpViewer;
  readonly workspace: McpWorkspace;
}

export interface McpViewer {
  readonly role: UserRole;
  readonly userId: string;
  readonly workspaceId: string;
}

export interface McpOutlineViewer extends McpViewer {
  readonly tokenScope: SearchTokenScope;
}

export interface McpOutlineEntry {
  readonly hasChildren: boolean;
  readonly id: string;
  readonly isCollection: boolean;
  readonly propertyValues: PagePropertyValues | null;
  readonly title: string;
}

/** An ancestor the agent cannot see has no id or title. */
export type McpAncestor =
  | { readonly id: string; readonly isReadable: true; readonly title: string }
  | { readonly id: null; readonly isReadable: false; readonly title: null };

export interface McpOutlineReader {
  readonly listAncestors: (pageId: string, viewer: McpOutlineViewer) => Promise<readonly McpAncestor[]>;
  readonly listChildren: (
    spaceId: string,
    parentId: string | null,
    viewer: McpOutlineViewer,
    window: { readonly skip: number; readonly take: number },
  ) => Promise<{ readonly entries: readonly McpOutlineEntry[]; readonly total: number }>;
  readonly listReadable: (pageIds: readonly string[], viewer: McpOutlineViewer) => Promise<readonly McpPagePlace[]>;
}

export interface McpPagePlace {
  readonly id: string;
  readonly spaceId: string;
  readonly title: string;
}

export interface McpPerson {
  readonly id: string;
  readonly name: string;
}

/** A member a row can be given to: named by name, by email or by id. */
export interface McpAssignablePerson extends McpPerson {
  readonly email: string;
}

/** A file as the portal's upload takes it: the page it is attached to decides who may upload it. */
export interface McpFileUpload {
  readonly buffer: Buffer;
  readonly mimeType: string;
  readonly originalFilename: string;
  readonly ownerId: string;
  readonly pageId: string;
  readonly role: UserRole;
  readonly size: number;
  readonly workspaceId: string;
}

export interface McpUploadedFile {
  readonly id: string;
  readonly mimeType: string;
  readonly originalFilename: string;
  readonly size: number;
}

export interface McpFileUploader {
  readonly upload: (input: McpFileUpload) => Promise<Result<McpUploadedFile, McpRefusal>>;
}

export interface McpPeopleReader {
  readonly listAssignableMembers: (workspaceId: string) => Promise<readonly McpAssignablePerson[]>;
}

export interface McpBacklink {
  readonly id: string;
  readonly spaceId: string;
  readonly title: string;
}

export interface McpBacklinkReader {
  readonly listBacklinks: (
    pageId: string,
    workspaceId: string,
    userId: string,
    role: UserRole,
  ) => Promise<{ readonly items: readonly McpBacklink[] }>;
}

/**
 * A link names the page and, with `#`, the block; a bare id may be either and is
 * tried as a page first.
 */
export type McpAddress =
  | { readonly blockId: string | null; readonly kind: 'page'; readonly pageId: string }
  | { readonly id: string; readonly kind: 'id' }
  | { readonly kind: 'invalid' };

export interface McpWorkspace {
  readonly id: string;
  readonly name: string;
}

export interface McpSpace {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly visibility: SpaceVisibility;
}

export interface McpPage {
  readonly agentGuideSummary?: null | string;
  readonly content: PageContent;
  readonly id: string;
  readonly lifecycle: PageLifecycle;
  readonly lockedAt: Date | null;
  readonly order: number;
  readonly owner: null | McpPerson;
  readonly parentId: null | string;
  readonly propertyValues: PagePropertyValues | null;
  readonly spaceId: string;
  readonly title: string;
  readonly verificationExpiresAt: Date | null;
  readonly verifiedAt: Date | null;
  readonly verifiedBy: null | McpPerson;
  readonly version: number;
}

export type McpPageSource = Omit<McpPage, 'content'> & { readonly content: unknown };

/** The place is where permission was checked: the parent's, or the space itself for a space root. */
export interface McpCreationPlace {
  readonly parentId: string | null;
  readonly parentPlace: AccessTokenPlace;
  readonly spaceId: string;
}

export interface McpOpenedPage {
  readonly page: McpPageSource;
  readonly place: AccessTokenPlace;
}

export interface McpOpenRow {
  readonly listNames: McpNameLister;
  readonly place: AccessTokenPlace;
  readonly row: McpPageSource;
  readonly shape: McpCollectionShape;
}

/** Not visible and nonexistent get the same answer, so existence is not leaked. */
export type McpPageReadResult = Result<McpPageSource>;

export type McpPrincipal = AccessTokenPrincipal;

export interface McpPrincipalResolver {
  readonly resolve: () => Promise<McpPrincipal | null>;
}

export interface McpWorkspaceReader {
  readonly resolveForUser: (userId: string, role: UserRole) => Promise<McpWorkspace>;
}

export interface McpSpaceReader {
  readonly listAccessible: (workspaceId: string, userId: string, role: UserRole) => Promise<readonly McpSpace[]>;
}

export interface McpGrantPlace {
  readonly pageId: string;
  readonly place: AccessTokenPlace;
}

export interface McpPageAgentRuleSet {
  readonly rules: string;
  readonly scope: AgentRulesScope;
  readonly sourceId: string;
  readonly spaceId: string;
  readonly title: string;
}

export interface McpPageReader {
  readonly getAccessible: (
    pageId: string,
    workspaceId: string,
    userId: string,
    role: UserRole,
  ) => Promise<McpPageReadResult>;
  readonly readAgentGuideIds: (
    pageId: string,
    workspaceId: string,
    userId: string,
    role: UserRole,
  ) => Promise<readonly string[]>;
  readonly readSpaceAgentGuideIds: (
    spaceId: string,
    workspaceId: string,
    userId: string,
    role: UserRole,
  ) => Promise<readonly string[]>;
  readonly readAgentRules: (
    pageId: string,
    workspaceId: string,
    userId: string,
    role: UserRole,
  ) => Promise<readonly McpPageAgentRuleSet[]>;
  readonly readSpaceAgentRules: (
    spaceId: string,
    workspaceId: string,
    userId: string,
    role: UserRole,
  ) => Promise<readonly McpPageAgentRuleSet[]>;
}

export interface McpServerDependencies {
  readonly actionLog: McpActionLog;
  readonly backlinks: McpBacklinkReader;
  readonly collections: McpCollectionService;
  readonly content: McpContentEditor;
  readonly discussions: McpDiscussions;
  readonly drawings: McpDrawingValidator;
  readonly files: McpFileUploader;
  readonly observer: McpObserver;
  readonly outline: McpOutlineReader;
  readonly pages: McpPageManager;
  readonly proposals: McpPageProposals;
  readonly reviewInbox: McpReviewInbox;
  readonly reviews: McpPageReviews;
  readonly pagesService: McpPageReader;
  readonly people: McpPeopleReader;
  readonly placeReader: AccessTokenPlaceReader;
  readonly portalUrl: string;
  readonly principalResolver: McpPrincipalResolver;
  readonly rows: McpRowWriter;
  readonly searchService: SearchReader & PageBlockSearchReader;
  readonly spaceContext: McpSpaceAgentContext;
  readonly spacesService: McpSpaceReader;
  readonly templates: McpTemplateService;
  readonly workspacesService: McpWorkspaceReader;
}

export type McpCallOutcome = (typeof MCP_CALL_OUTCOMES)[keyof typeof MCP_CALL_OUTCOMES];

export type McpDrawingDependencies = Pick<McpServerDependencies, 'drawings'>;

/** Fixed label, safe to log without copying agent-written text. */
export type McpRefusalReason = (typeof MCP_REFUSAL_REASONS)[keyof typeof MCP_REFUSAL_REASONS];

export interface McpFinishedCall {
  readonly durationMs: number;
  readonly outcome: McpCallOutcome;
  readonly refusal?: McpRefusalReason;
  readonly tool: string;
}

export interface McpLogger {
  readonly error: (fields: object, message: string) => void;
  readonly info: (fields: object, message: string) => void;
}

/** Required on purpose: each entry point (HTTP, stdio) must say where its failures go. */
export interface McpObserver {
  readonly callFinished: (call: McpFinishedCall) => void;
  readonly unexpected: (error: unknown, where: string) => void;
}

/**
 * `requires` lists permissions that unlock the tool; holding one anywhere suffices,
 * and each call rechecks its own place with the nearest rule.
 */
export interface McpToolDefinition {
  readonly name: string;
  readonly register: (server: McpServer, dependencies: McpServerDependencies) => void;
  readonly requires: readonly AccessTokenPermission[];
}
