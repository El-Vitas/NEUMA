import type { PageProposalDecision } from '@neuma/shared';
import type { z } from 'zod';
import type { PageContent } from '../../types/pages.types';
import type { pageProposalSchema, pageProposalSummarySchema } from '../schemas/pages.proposals.schemas';

export type PageProposalView = z.infer<typeof pageProposalSchema>;

export type PageProposalSummaryView = z.infer<typeof pageProposalSummarySchema>;

export interface UsePageProposalsInput {
  readonly pageId: string;
  readonly spaceId: string;
}

export interface ProposalWriting {
  readonly content: PageContent;
  readonly label: string;
  readonly reason: string;
  readonly title: string;
  readonly trashes: boolean;
}

export interface ProposalHandlers {
  readonly apply: () => void;
  readonly decide: (decision: PageProposalDecision, comment: string) => void;
  readonly discard: () => void;
  readonly rebase: () => void;
  readonly remark: (body: string, onSaved: () => void) => void;
  readonly send: () => void;
}
