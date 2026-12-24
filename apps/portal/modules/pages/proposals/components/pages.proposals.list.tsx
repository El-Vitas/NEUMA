'use client';

import { useTranslations } from 'next-intl';
import { PAGE_PROPOSAL_STATUS_LABEL_KEY } from '../constants/pages.proposals.constants';
import type { PageProposalSummaryView } from '../types/pages.proposals.types';

interface IProps {
  readonly isPending: boolean;
  readonly onOpen: (proposalId: string) => void;
  readonly summaries: readonly PageProposalSummaryView[];
}

export const PagesProposalList = ({ isPending, onOpen, summaries }: IProps) => {
  const t = useTranslations('pages.proposals');
  if (summaries.length === 0) return <p className="text-sm">{t('none')}</p>;

  return (
    <ul className="divide-y">
      {summaries.map((summary) => (
        <li key={summary.id}>
          <button
            className="hover:bg-muted flex min-h-11 w-full flex-col items-start px-2 py-1 text-left"
            disabled={isPending}
            onClick={() => onOpen(summary.id)}
            type="button"
          >
            <span className="text-sm wrap-break-word">{summary.label === '' ? t('untitled') : summary.label}</span>
            <span className="text-muted-foreground text-xs">
              {t(PAGE_PROPOSAL_STATUS_LABEL_KEY[summary.status])} · {summary.authorName}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
};
