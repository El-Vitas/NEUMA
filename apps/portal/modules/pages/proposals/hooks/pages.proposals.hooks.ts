'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { callAction, isActionSuccess } from '@/shared/lib/action-result';
import {
  applyPageProposalAction,
  decidePageProposalAction,
  discardPageProposalAction,
  listPageProposalsAction,
  readPageProposalAction,
  rebasePageProposalAction,
  remarkPageProposalAction,
  savePageProposalAction,
  sendPageProposalAction,
} from '../server/actions/pages.proposals.actions';
import type {
  PageProposalSave,
  PageProposalSummaryView,
  PageProposalView,
  ProposalHandlers,
  ProposalWriting,
  UsePageProposalsInput,
} from '../types/pages.proposals.types';

/** The proposals of a page, asked for when their dialog opens; the one open is replaced by every answer about it. */
export const usePageProposals = ({ pageId, spaceId }: UsePageProposalsInput) => {
  const t = useTranslations('pages.proposals');
  const router = useRouter();
  const [summaries, setSummaries] = useState<readonly PageProposalSummaryView[] | null>(null);
  const [proposal, setProposal] = useState<PageProposalView | null>(null);
  const [isPending, startTransition] = useTransition();

  const run = <TData>(
    request: () => Promise<unknown>,
    onData: (data: TData) => void,
    failure: string,
    onFailure?: () => void,
  ): void => {
    startTransition(async () => {
      const result = await callAction(request);
      if (!isActionSuccess<TData>(result)) {
        toast.error(failure);
        onFailure?.();
        return;
      }
      onData(result.data);
    });
  };

  const load = (): void => {
    setProposal(null);
    run<PageProposalSummaryView[]>(() => listPageProposalsAction({ pageId, spaceId }), setSummaries, t('loadError'));
  };

  const open = (proposalId: string): void =>
    run<PageProposalView>(() => readPageProposalAction({ pageId, proposalId, spaceId }), setProposal, t('loadError'));

  const change = (request: (proposalId: string) => Promise<unknown>, onDone?: () => void): void => {
    if (proposal === null) return;
    const proposalId = proposal.id;
    run<PageProposalView>(
      () => request(proposalId),
      (changed) => {
        setProposal(changed);
        onDone?.();
      },
      t('actionError'),
      // A refusal usually means it changed elsewhere, so it is read again.
      () => open(proposalId),
    );
  };

  const handlers: ProposalHandlers = {
    apply: () => {
      if (proposal === null) return;
      const { revision } = proposal;
      // The page on screen is read again: the proposal just changed it.
      change((proposalId) => applyPageProposalAction({ pageId, proposalId, revision, spaceId }), router.refresh);
    },
    decide: (decision, comment) => {
      if (proposal === null) return;
      const { revision } = proposal;
      change((proposalId) => decidePageProposalAction({ comment, decision, pageId, proposalId, revision, spaceId }));
    },
    discard: () => {
      if (proposal === null) return;
      const proposalId = proposal.id;
      run<null>(() => discardPageProposalAction({ pageId, proposalId, spaceId }), load, t('actionError'));
    },
    rebase: () => change((proposalId) => rebasePageProposalAction({ pageId, proposalId, spaceId })),
    remark: (body, onSaved) =>
      change((proposalId) => remarkPageProposalAction({ body, pageId, proposalId, spaceId }), onSaved),
    send: () => change((proposalId) => sendPageProposalAction({ pageId, proposalId, spaceId })),
  };

  /** `proposalId` null starts a draft; what comes back is shown as it was saved. */
  const save = (proposalId: null | string, writing: ProposalWriting, shouldSend: boolean, onSaved: () => void): void =>
    run<PageProposalSave>(
      () => savePageProposalAction({ ...writing, pageId, proposalId, shouldSend, spaceId }),
      ({ proposal: saved, sendFailed }) => {
        if (sendFailed) toast.error(t('sendFailed'));
        setProposal(saved);
        onSaved();
      },
      t('saveError'),
    );

  return { handlers, isPending, load, open, proposal, save, summaries };
};
