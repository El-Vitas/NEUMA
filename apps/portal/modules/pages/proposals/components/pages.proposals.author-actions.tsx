'use client';

import { PAGE_PROPOSAL_STATUS } from '@neuma/shared';
import { useTranslations } from 'next-intl';
import { Button } from '@/shared/components/ui/button';
import type { PageProposalView, ProposalHandlers } from '../types/pages.proposals.types';

interface IProps {
  readonly handlers: ProposalHandlers;
  readonly isPending: boolean;
  readonly proposal: PageProposalView;
}

export const PagesProposalAuthorActions = ({ handlers, isPending, proposal }: IProps) => {
  const t = useTranslations('pages.proposals');
  const isDraft = proposal.status === PAGE_PROPOSAL_STATUS.draft;
  const isUnsent = proposal.canEdit && (isDraft || proposal.status === PAGE_PROPOSAL_STATUS.changesRequested);
  const isStale = proposal.canEdit && proposal.conflicts.length > 0;

  return (
    <div className="flex flex-wrap justify-end gap-2">
      {proposal.canEdit && isDraft && (
        <Button disabled={isPending} onClick={handlers.discard} size="sm" type="button" variant="outline">
          {t('discard')}
        </Button>
      )}
      {isStale && (
        <Button disabled={isPending} onClick={handlers.rebase} size="sm" type="button" variant="outline">
          {t('rebase')}
        </Button>
      )}
      {isUnsent && (
        <Button disabled={isPending} onClick={handlers.send} size="sm" type="button">
          {t('send')}
        </Button>
      )}
      {proposal.canApply && (
        <Button disabled={isPending} onClick={handlers.apply} size="sm" type="button">
          {t('apply')}
        </Button>
      )}
    </div>
  );
};
