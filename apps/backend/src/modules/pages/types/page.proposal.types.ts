import type { PageContent, PageContentJson, PageProposalDecision, PageProposalStatus, Result } from '@neuma/shared';
import type {
  PageAccessDeniedError,
  PageBlockEditError,
  PageContentValidationError,
  PageLifecycleError,
  PageLockedError,
  PagePropertyValidationError,
  PageProposalCommentRequiredError,
  PageProposalForbiddenError,
  PageProposalNotFoundError,
  PageProposalStateError,
  PageReviewOutdatedError,
  PageUnderReviewError,
} from '../domain/page.error';
import type { ProposalPerson } from '../domain/page.proposal.domain.types';

export type ProposalValues = Readonly<Record<string, PageContentJson>>;

/** What a page says, as a proposal compares it. */
export interface ProposalPageText {
  readonly content: PageContent;
  readonly title: string;
  readonly values: ProposalValues;
}

export interface ProposalDraft {
  readonly content?: unknown;
  /** A change to the proposed document, for callers that write block by block; used instead of `content`. */
  readonly edit?: ((current: PageContent) => Result<PageContent, string>) | undefined;
  readonly label?: string | undefined;
  readonly reason?: string | undefined;
  readonly title?: string | undefined;
  readonly trashes?: boolean | undefined;
  readonly values?: ProposalValues | undefined;
}

export interface ProposalAnswerInput {
  readonly comment: string;
  readonly decision: PageProposalDecision;
  readonly revision: number;
}

export interface ProposalRemarkInput {
  readonly blockId: null | string;
  readonly body: string;
  readonly parentId: null | string;
}

export interface StoredProposal {
  readonly authorId: string;
  readonly authorName: string;
  readonly authorTokenId: null | string;
  readonly base: ProposalPageText;
  readonly createdAt: Date;
  readonly id: string;
  readonly label: string;
  readonly pageId: string;
  readonly proposed: ProposalPageText;
  readonly reason: string;
  readonly revision: number;
  readonly sentAt: Date | null;
  readonly status: PageProposalStatus;
  readonly trashes: boolean;
}

/** A proposal as a listing needs it, without its documents. */
export type StoredProposalSummary = Pick<
  StoredProposal,
  'authorId' | 'authorName' | 'authorTokenId' | 'createdAt' | 'id' | 'label' | 'revision' | 'sentAt' | 'status'
>;

export interface ProposalEdit {
  readonly base?: ProposalPageText;
  readonly label: string;
  readonly proposed: ProposalPageText;
  readonly reason: string;
  readonly trashes: boolean;
}

export interface ProposalTransition {
  readonly from: readonly PageProposalStatus[];
  readonly to: PageProposalStatus;
}

/** What an answer does to the proposal; nothing for an approval. */
export interface ProposalAnswerOutcome {
  readonly closedAt?: Date | null;
  readonly status?: PageProposalStatus;
}

/** The page as the person acting on it reaches it. */
export interface ProposalScope {
  readonly approvers: readonly ProposalPerson[];
  readonly canWrite: boolean;
  readonly current: ProposalPageText;
  readonly isLocked: boolean;
  readonly isProtected: boolean;
  readonly spaceId: string;
}

export interface ProposalOutcome {
  readonly conflicts: readonly string[];
  readonly content: PageContent;
  readonly title: string;
  /** Only the values the proposal changes and the page can take. */
  readonly values: ProposalValues;
}

/** A proposal together with the page it is about, as one person reaches both. */
export interface OpenedProposal {
  readonly proposal: StoredProposal;
  readonly scope: ProposalScope;
}

export type PageProposalFailure =
  | PageAccessDeniedError
  | PageBlockEditError
  | PageContentValidationError
  | PageLifecycleError
  | PageLockedError
  | PagePropertyValidationError
  | PageProposalCommentRequiredError
  | PageProposalForbiddenError
  | PageProposalNotFoundError
  | PageProposalStateError
  | PageReviewOutdatedError
  | PageUnderReviewError;
