'use client';

import { useTranslations } from 'next-intl';
import {
  PAGE_PROPOSAL_CHANGE_LABEL_KEY,
  PAGE_PROPOSAL_DECISION_LABEL_KEY,
  PAGE_PROPOSAL_STATUS_LABEL_KEY,
} from '../constants/pages.proposals.constants';
import { formatProposalValue, readNodeText } from '../lib/pages.proposals.lib';
import type { PageProposalView, ProposalHandlers } from '../types/pages.proposals.types';
import { PagesProposalAuthorActions } from './pages.proposals.author-actions';
import { PagesProposalDecision } from './pages.proposals.decision';
import { PagesProposalDifference } from './pages.proposals.difference';
import { PagesProposalRemarks } from './pages.proposals.remarks';

interface IProps {
  readonly handlers: ProposalHandlers;
  readonly isPending: boolean;
  readonly proposal: PageProposalView;
}

export const PagesProposalReview = ({ handlers, isPending, proposal }: IProps) => {
  const t = useTranslations('pages.proposals');
  const waiting = proposal.waitingFor.map((person) => person.name).join(', ');

  return (
    <article className="space-y-3">
      <header className="space-y-1">
        <h3 className="font-medium wrap-break-word">{proposal.label === '' ? t('untitled') : proposal.label}</h3>
        <p className="text-muted-foreground text-xs">
          {t(PAGE_PROPOSAL_STATUS_LABEL_KEY[proposal.status])} · {proposal.authorName}
          {proposal.isByAgent ? ` · ${t('byAgent')}` : ''}
        </p>
        {proposal.reason !== '' && <p className="text-sm wrap-break-word">{proposal.reason}</p>}
      </header>
      {proposal.trashes && <p className="text-destructive text-sm">{t('trashes')}</p>}
      {proposal.conflicts.length > 0 && <p className="text-warning text-sm">{t('stale')}</p>}
      <ul className="space-y-3">
        {proposal.title !== null && (
          <PagesProposalDifference after={proposal.title.after} before={proposal.title.before} heading={t('title')} />
        )}
        {proposal.values.map((value) => (
          <PagesProposalDifference
            after={formatProposalValue(value.after)}
            before={formatProposalValue(value.before)}
            heading={value.key}
            key={value.key}
          />
        ))}
        {proposal.changes.map((change) => (
          <PagesProposalDifference
            after={formatProposalValue(readNodeText(change.after))}
            before={formatProposalValue(readNodeText(change.before))}
            heading={t(PAGE_PROPOSAL_CHANGE_LABEL_KEY[change.kind])}
            isConflicting={proposal.conflicts.includes(change.blockId)}
            key={change.blockId}
          />
        ))}
      </ul>
      {proposal.answers.length > 0 && (
        <ul className="space-y-1 text-sm">
          {proposal.answers.map((answer) => (
            <li className="wrap-break-word" key={`${answer.userId}:${answer.createdAt}`}>
              {answer.name} · {t(PAGE_PROPOSAL_DECISION_LABEL_KEY[answer.decision])}
              {answer.isByAgent ? ` · ${t('byAgent')}` : ''}
              {answer.isCurrent ? '' : ` · ${t('earlierRevision')}`}
              {answer.comment === '' ? '' : ` — ${answer.comment}`}
            </li>
          ))}
        </ul>
      )}
      {waiting !== '' && <p className="text-muted-foreground text-sm">{t('waitingFor', { names: waiting })}</p>}
      <PagesProposalRemarks comments={proposal.comments} isPending={isPending} onRemark={handlers.remark} />
      {proposal.canDecide && (
        <PagesProposalDecision isPending={isPending} key={proposal.revision} onDecide={handlers.decide} />
      )}
      <PagesProposalAuthorActions handlers={handlers} isPending={isPending} proposal={proposal} />
    </article>
  );
};
