'use client';

import type { PageLifecycle } from '@neuma/shared';
import { GitPullRequestArrow } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/shared/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog';
import { FOCUS_RING_CLASS } from '@/shared/constants/ui.constants';
import type { PageContent } from '../../types/pages.types';
import { usePageProposals } from '../hooks/pages.proposals.hooks';
import { toProposalWriting } from '../lib/pages.proposals.lib';
import type { ProposalWriting } from '../types/pages.proposals.types';
import { PagesProposalComposer } from './pages.proposals.composer';
import { PagesProposalList } from './pages.proposals.list';
import { PagesProposalReview } from './pages.proposals.review';

interface IProps {
  readonly canEdit: boolean;
  /** The page as the editor holds it now, which a new proposal starts from. */
  readonly readContent: () => PageContent;
  /** False for accounts the server answers no proposals to. */
  readonly isAvailable: boolean;
  readonly isLocked: boolean;
  readonly lifecycle: PageLifecycle;
  readonly pageId: string;
  readonly spaceId: string;
  readonly title: string;
}

export const PagesProposalDialog = (props: IProps) => {
  const { canEdit, isLocked, lifecycle, pageId, readContent, spaceId, title } = props;
  const canPropose = canEdit && !isLocked && lifecycle === 'ACTIVE';
  const t = useTranslations('pages.proposals');
  const [isOpen, setIsOpen] = useState(false);
  const [isWriting, setIsWriting] = useState(false);
  const [startingContent, setStartingContent] = useState<PageContent | null>(null);
  const proposals = usePageProposals({ pageId, spaceId });
  const { proposal, summaries } = proposals;

  const showList = (): void => {
    setIsWriting(false);
    proposals.load();
  };

  const startWriting = (): void => {
    setStartingContent(readContent());
    setIsWriting(true);
  };

  const openDialog = (): void => {
    setIsOpen(true);
    showList();
  };

  const save = (writing: ProposalWriting, shouldSend: boolean): void =>
    proposals.save(proposal?.id ?? null, writing, shouldSend, () => setIsWriting(false));

  if (!props.isAvailable) return null;

  return (
    <>
      <button
        aria-label={t('open')}
        className={cn('text-muted-foreground hover:text-foreground grid size-11 place-items-center', FOCUS_RING_CLASS)}
        onClick={openDialog}
        title={t('open')}
        type="button"
      >
        <GitPullRequestArrow aria-hidden="true" className="size-4" />
      </button>
      <Dialog onOpenChange={setIsOpen} open={isOpen}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t('dialogTitle')}</DialogTitle>
            <DialogDescription>{t('dialogDescription')}</DialogDescription>
          </DialogHeader>
          {(proposal !== null || isWriting) && (
            <div>
              <Button onClick={showList} size="sm" type="button" variant="ghost">
                {t('back')}
              </Button>
            </div>
          )}
          {isWriting && startingContent !== null && (
            <PagesProposalComposer
              initial={toProposalWriting(proposal, { content: startingContent, title })}
              isPending={proposals.isPending}
              onSave={save}
              spaceId={spaceId}
            />
          )}
          {!isWriting && proposal !== null && (
            <>
              <PagesProposalReview
                handlers={proposals.handlers}
                isPending={proposals.isPending}
                key={proposal.id}
                proposal={proposal}
              />
              {proposal.draft !== null && (
                <div className="flex justify-end">
                  <Button onClick={startWriting} size="sm" type="button" variant="outline">
                    {t('edit')}
                  </Button>
                </div>
              )}
            </>
          )}
          {!isWriting && proposal === null && summaries !== null && (
            <>
              <PagesProposalList isPending={proposals.isPending} onOpen={proposals.open} summaries={summaries} />
              {canPropose && !summaries.some((summary) => summary.status === 'DRAFT') && (
                <div className="flex justify-end">
                  <Button onClick={startWriting} size="sm" type="button">
                    {t('propose')}
                  </Button>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
