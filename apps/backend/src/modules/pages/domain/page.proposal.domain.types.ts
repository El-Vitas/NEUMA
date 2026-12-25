import type { PageProposalDecision } from '@neuma/shared';

export interface ProposalPerson {
  readonly name: string;
  readonly userId: string;
}

export interface StoredProposalAnswer {
  readonly comment: string;
  readonly createdAt: Date;
  readonly decidedByTokenId: null | string;
  readonly decision: PageProposalDecision;
  readonly name: string;
  readonly proposalRevision: number;
  readonly userId: string;
}
