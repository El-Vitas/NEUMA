import type { PageContent, PageProposal, PageProposalDecision, PageProposalSummary, Result } from '@neuma/shared';
import type { z } from 'zod';
import type { DomainError } from '../../../common/domain/domain.error';
import type { proposeChangeInputSchema, proposeChangeOutputSchema } from '../schemas/mcp.page-proposal.schemas';
import type { McpPageReviewViewer } from './mcp.page-review.types';
import type { McpCall, McpServerDependencies } from './mcp.types';

export type McpProposeChangeInput = z.infer<typeof proposeChangeInputSchema>;

export type McpProposeChangeOutput = z.infer<typeof proposeChangeOutputSchema>;

export interface McpProposalOverview {
  readonly author: string;
  readonly byAgent: boolean;
  readonly id: string;
  readonly label: string;
  readonly revision: number;
  readonly status: PageProposalSummary['status'];
}

export interface McpProposalDraft {
  readonly edit?: ((current: PageContent) => Result<PageContent, string>) | undefined;
  readonly label?: string | undefined;
  readonly reason?: string | undefined;
  readonly title?: string | undefined;
  readonly trashes?: boolean | undefined;
}

export type McpProposalEdit = NonNullable<McpProposalDraft['edit']>;

export interface McpProposalCall {
  readonly call: McpCall;
  readonly dependencies: McpServerDependencies;
  readonly input: McpProposeChangeInput;
  readonly pageId: string;
}

/** What acting on a proposal does to the page beyond its text. */
export interface McpProposedEffects {
  readonly changesRow: boolean;
  readonly trashes: boolean;
}

type McpProposalResult = Promise<Result<PageProposal, DomainError>>;

/** The same service as the portal, so the same rules apply. */
export interface McpPageProposals {
  readonly answer: (
    pageId: string,
    proposalId: string,
    answer: { readonly comment: string; readonly decision: PageProposalDecision; readonly revision: number },
    viewer: McpPageReviewViewer,
  ) => McpProposalResult;
  readonly apply: (
    pageId: string,
    proposalId: string,
    revision: number,
    viewer: McpPageReviewViewer,
  ) => McpProposalResult;
  readonly discard: (
    pageId: string,
    proposalId: string,
    viewer: McpPageReviewViewer,
  ) => Promise<Result<void, DomainError>>;
  readonly list: (
    pageId: string,
    viewer: McpPageReviewViewer,
  ) => Promise<Result<readonly PageProposalSummary[], DomainError>>;
  readonly read: (pageId: string, proposalId: string, viewer: McpPageReviewViewer) => McpProposalResult;
  readonly rebase: (pageId: string, proposalId: string, viewer: McpPageReviewViewer) => McpProposalResult;
  readonly remark: (
    pageId: string,
    proposalId: string,
    remark: { readonly blockId: null | string; readonly body: string; readonly parentId: null | string },
    viewer: McpPageReviewViewer,
  ) => McpProposalResult;
  readonly revise: (
    pageId: string,
    proposalId: string,
    draft: McpProposalDraft,
    viewer: McpPageReviewViewer,
  ) => McpProposalResult;
  readonly send: (pageId: string, proposalId: string, viewer: McpPageReviewViewer) => McpProposalResult;
  readonly write: (pageId: string, draft: McpProposalDraft, viewer: McpPageReviewViewer) => McpProposalResult;
}
