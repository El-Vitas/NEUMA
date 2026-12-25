'use client';

import { PAGE_PROPOSAL_DECISION, PAGE_PROPOSAL_TEXT_MAX_LENGTH, type PageProposalDecision } from '@neuma/shared';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';

interface IProps {
  readonly isPending: boolean;
  readonly onDecide: (decision: PageProposalDecision, comment: string) => void;
}

export const PagesProposalDecision = ({ isPending, onDecide }: IProps) => {
  const t = useTranslations('pages.proposals');
  const fieldId = useId();
  const [comment, setComment] = useState('');
  const isWithoutReason = comment.trim() === '';

  return (
    <div className="space-y-2">
      <label className="text-muted-foreground text-sm" htmlFor={fieldId}>
        {t('answerReason')}
      </label>
      <Input
        disabled={isPending}
        id={fieldId}
        maxLength={PAGE_PROPOSAL_TEXT_MAX_LENGTH}
        onChange={(event) => setComment(event.target.value)}
        value={comment}
      />
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          disabled={isPending || isWithoutReason}
          onClick={() => onDecide(PAGE_PROPOSAL_DECISION.changesRequested, comment.trim())}
          size="sm"
          type="button"
          variant="outline"
        >
          {t('requestChanges')}
        </Button>
        <Button
          disabled={isPending || isWithoutReason}
          onClick={() => onDecide(PAGE_PROPOSAL_DECISION.rejected, comment.trim())}
          size="sm"
          type="button"
          variant="outline"
        >
          {t('reject')}
        </Button>
        <Button
          disabled={isPending}
          onClick={() => onDecide(PAGE_PROPOSAL_DECISION.approved, comment.trim())}
          size="sm"
          type="button"
        >
          {t('approve')}
        </Button>
      </div>
    </div>
  );
};
