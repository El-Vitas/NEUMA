import type { AgentRulesPageScope, PageContent, PageLifecycle } from '@neuma/shared';
import type { Command } from 'prosemirror-state';
import type { PageCoverValue } from '../appearance/types/pages.cover.types';
import type { PageIcon } from '../appearance/types/pages.icon.types';
import type { PagePropertyValues } from '../collections/types/pages.schema.types';

export type { PageContent, PageContentInlineNode, PageContentNode, PageLifecycle } from '@neuma/shared';

export type PageEditorCommandKind = 'block' | 'mark' | 'history';

export type PageEditorCommandGroup = 'recent' | 'text' | 'lists' | 'media' | 'advanced';

export interface PageEditorCommand {
  readonly group?: PageEditorCommandGroup;
  readonly kind: PageEditorCommandKind;
  readonly labelKey: string;
  readonly mark?: string;
  readonly run: Command;
}

export interface PageAuthor {
  readonly id: string;
  readonly name: string;
}

export type PageAssetNodeType = 'audio' | 'file' | 'image' | 'video';

export interface PageAssetInsertCommandOptions {
  readonly alt?: string;
  readonly assetId: string;
  readonly caption?: string;
  readonly mimeType?: string;
  readonly size?: number;
}

export interface PageMentionInsertCommandOptions {
  readonly label: string;
  readonly pageId: string;
  readonly spaceId: string;
}

export interface PageComputedValues {
  readonly computedErrors?: Readonly<Record<string, { readonly code: string; readonly message: string }>>;
  readonly propertyValues: PagePropertyValues | null;
}

export interface PageSummary {
  readonly agentGuideIds?: null | readonly string[];
  readonly agentGuideSummary?: null | string;
  readonly agentGuidesScope?: AgentRulesPageScope | null;
  readonly agentRules?: null | string;
  readonly agentRulesScope?: AgentRulesPageScope | null;
  /** True when the viewer's role on this page allows editing it; the backend resolves it like the write path does. */
  readonly canEdit: boolean;
  /** Why a formula or rollup of the row could not be computed; only set on a row opened on its own page. */
  readonly computedErrors?: Readonly<Record<string, { readonly code: string; readonly message: string }>>;
  readonly content: PageContent;
  readonly cover?: PageCoverValue | null;
  readonly createdAt: Date;
  readonly createdBy: null | PageAuthor;
  /** True when the page declares its own access instead of following its parent or the space. */
  readonly hasOwnPermissions?: boolean;
  readonly icon?: PageIcon | null;
  readonly id: string;
  readonly lifecycle: PageLifecycle;
  readonly lockedAt?: Date | null;
  readonly reviewProtectedAt?: Date | null;
  readonly order: number;
  readonly owner?: null | PageAuthor;
  readonly parentId: null | string;
  readonly propertyValues: PagePropertyValues | null;
  readonly spaceId: string;
  readonly title: string;
  readonly updatedAt: Date;
  readonly updatedBy: null | PageAuthor;
  /** Null means a verified page never expires. */
  readonly verificationExpiresAt?: Date | null;
  /** Kept when the verification expires. */
  readonly verifiedAt?: Date | null;
  readonly verifiedBy?: null | PageAuthor;
  readonly version: number;
}

/** What a mention, a link, a subpage or a relation shows of another page: no content and no list of pages. */
export interface PageReference {
  readonly icon?: PageIcon | null;
  readonly id: string;
  readonly lifecycle: PageLifecycle;
  readonly spaceId: string;
  readonly title: string;
}

/** The content of a page another page borrows a block from. */
export interface PageSyncedSource {
  readonly content: PageContent;
  readonly id: string;
}
