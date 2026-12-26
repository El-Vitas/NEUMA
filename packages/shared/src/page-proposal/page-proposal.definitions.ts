import type { PageContent, PageContentJson } from '../schemas/page-content.schema.js';
import type { PageBlockChange } from '../page-document/page-document.types.js';

export const PAGE_PROPOSAL_LABEL_MAX_LENGTH = 200;
export const PAGE_PROPOSAL_TEXT_MAX_LENGTH = 4000;

/** How a conflict over the title is named, among the block ids and property keys. */
export const PAGE_PROPOSAL_TITLE_CONFLICT = 'title';

export const PAGE_PROPOSAL_STATUS = {
  applied: 'APPLIED',
  changesRequested: 'CHANGES_REQUESTED',
  draft: 'DRAFT',
  open: 'OPEN',
  rejected: 'REJECTED',
} as const;

export const PAGE_PROPOSAL_DECISION = {
  approved: 'APPROVED',
  changesRequested: 'CHANGES_REQUESTED',
  rejected: 'REJECTED',
} as const;

export type PageProposalStatus = (typeof PAGE_PROPOSAL_STATUS)[keyof typeof PAGE_PROPOSAL_STATUS];
export type PageProposalDecision = (typeof PAGE_PROPOSAL_DECISION)[keyof typeof PAGE_PROPOSAL_DECISION];

export interface PageProposalSummary {
  readonly authorId: string;
  readonly authorName: string;
  readonly createdAt: string;
  readonly id: string;
  readonly isByAgent: boolean;
  readonly label: string;
  readonly revision: number;
  readonly sentAt: null | string;
  readonly status: PageProposalStatus;
}

export interface PageProposalAnswer {
  readonly comment: string;
  readonly createdAt: string;
  readonly decision: PageProposalDecision;
  readonly isByAgent: boolean;
  /** An answer to an earlier revision no longer counts, but stays in view. */
  readonly isCurrent: boolean;
  readonly name: string;
  readonly userId: string;
}

export interface PageProposalRemark {
  readonly authorId: string;
  readonly authorName: string;
  readonly blockId: null | string;
  readonly body: string;
  readonly createdAt: string;
  readonly id: string;
  readonly parentId: null | string;
}

export interface PageProposalValueChange {
  readonly after: PageContentJson;
  readonly before: PageContentJson;
  readonly key: string;
}

export interface PageProposal extends PageProposalSummary {
  readonly answers: readonly PageProposalAnswer[];
  readonly canApply: boolean;
  readonly canDecide: boolean;
  readonly canEdit: boolean;
  readonly changes: readonly PageBlockChange[];
  readonly comments: readonly PageProposalRemark[];
  /** Blocks, `title` or property keys the page changed too since the proposal was written. */
  readonly conflicts: readonly string[];
  /** The whole proposed page, given only to who can still change it. */
  readonly draft: null | { readonly content: PageContent; readonly title: string };
  readonly reason: string;
  readonly title: null | { readonly after: string; readonly before: string };
  readonly trashes: boolean;
  readonly values: readonly PageProposalValueChange[];
  /** Approvers whose approval of this revision is still missing, by name. */
  readonly waitingFor: readonly { readonly name: string; readonly userId: string }[];
}
