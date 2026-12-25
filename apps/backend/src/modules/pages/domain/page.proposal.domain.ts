import { PAGE_PROPOSAL_DECISION, PAGE_PROPOSAL_STATUS, type PageProposalStatus } from '@neuma/shared';
import type { ProposalPerson, StoredProposalAnswer } from './page.proposal.domain.types';

export const canEditProposal = (status: PageProposalStatus): boolean =>
  status === PAGE_PROPOSAL_STATUS.draft ||
  status === PAGE_PROPOSAL_STATUS.open ||
  status === PAGE_PROPOSAL_STATUS.changesRequested;

export const canSendProposal = (status: PageProposalStatus): boolean =>
  status === PAGE_PROPOSAL_STATUS.draft || status === PAGE_PROPOSAL_STATUS.changesRequested;

export const isProposalAwaitingAnswers = (status: PageProposalStatus): boolean =>
  status === PAGE_PROPOSAL_STATUS.open || status === PAGE_PROPOSAL_STATUS.changesRequested;

/** Nobody approves their own change, so the author is neither asked nor awaited. */
export const listRequiredApprovers = (approvers: readonly ProposalPerson[], authorId: string): ProposalPerson[] =>
  approvers.filter((approver) => approver.userId !== authorId);

/** Those whose latest answer to this revision is not an approval. */
export const listMissingApprovals = (
  required: readonly ProposalPerson[],
  answers: readonly StoredProposalAnswer[],
  revision: number,
): ProposalPerson[] =>
  required.filter(
    ({ userId }) =>
      answers.findLast((answer) => answer.userId === userId && answer.proposalRevision === revision)?.decision !==
      PAGE_PROPOSAL_DECISION.approved,
  );

export const isProposalReady = ({
  conflicts,
  isProtected,
  missing,
  required,
  status,
}: {
  readonly conflicts: readonly string[];
  readonly isProtected: boolean;
  readonly missing: readonly ProposalPerson[];
  readonly required: readonly ProposalPerson[];
  readonly status: PageProposalStatus;
}): boolean =>
  status === PAGE_PROPOSAL_STATUS.open &&
  conflicts.length === 0 &&
  missing.length === 0 &&
  (required.length > 0 || !isProtected);
