'use client';

import { PAGE_PROPOSAL_TEXT_MAX_LENGTH } from '@neuma/shared';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import type { PageProposalView } from '../types/pages.proposals.types';

interface IProps {
  readonly comments: PageProposalView['comments'];
  readonly isPending: boolean;
  readonly onRemark: (body: string, onSaved: () => void) => void;
}

export const PagesProposalRemarks = ({ comments, isPending, onRemark }: IProps) => {
  const t = useTranslations('pages.proposals');
  const fieldId = useId();
  const [body, setBody] = useState('');

  // The words stay until they are stored, so a failure does not lose them.
  const remark = (): void => onRemark(body.trim(), () => setBody(''));

  return (
    <div className="space-y-2">
      {comments.length > 0 && (
        <ul className="space-y-1 text-sm">
          {comments.map((comment) => (
            <li className="wrap-break-word" key={comment.id}>
              <span className="text-muted-foreground">{comment.authorName}: </span>
              {comment.body}
            </li>
          ))}
        </ul>
      )}
      <label className="text-muted-foreground text-sm" htmlFor={fieldId}>
        {t('commentLabel')}
      </label>
      <Input
        disabled={isPending}
        id={fieldId}
        maxLength={PAGE_PROPOSAL_TEXT_MAX_LENGTH}
        onChange={(event) => setBody(event.target.value)}
        value={body}
      />
      <div className="flex justify-end">
        <Button disabled={isPending || body.trim() === ''} onClick={remark} size="sm" type="button" variant="outline">
          {t('comment')}
        </Button>
      </div>
    </div>
  );
};
