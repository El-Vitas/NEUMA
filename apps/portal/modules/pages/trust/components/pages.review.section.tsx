'use client';

import { PAGE_APPROVERS_MAX, PAGE_REVIEW_STATUS, type PageReview } from '@neuma/shared';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { Checkbox } from '@/shared/components/ui/checkbox';
import { Label } from '@/shared/components/ui/label';
import type { PagePersonOption } from '../../collections/types/pages.schema.types';
import {
  PAGE_REVIEW_DECISION_LABEL_KEY,
  PAGE_REVIEW_DECISION_TEXT_CLASS,
} from '../constants/pages.verification.constants';
import { listChoosablePeople } from '../lib/pages.verification.lib';
import { PagesReviewConfirm } from './pages.review.confirm';

interface IProps {
  /** The page changed after the text on screen was read. */
  readonly isOutdated?: boolean;
  readonly isPending: boolean;
  readonly onDecide: (isAccepted: boolean) => void;
  readonly onSave: (approverIds: readonly string[]) => void;
  readonly personOptions: readonly PagePersonOption[];
  readonly review: PageReview;
}

export const PagesReviewSection = ({
  isOutdated = false,
  isPending,
  onDecide,
  onSave,
  personOptions,
  review,
}: IProps) => {
  const t = useTranslations('pages.review');
  const headingId = useId();
  const fieldId = useId();
  const savedIds = review.approvers.map((approver) => approver.userId);
  const [chosen, setChosen] = useState<readonly string[]>(savedIds);
  const isWaitingForViewer = review.canDecide && review.status !== PAGE_REVIEW_STATUS.verified;
  const isUnchanged = chosen.length === savedIds.length && chosen.every((id) => savedIds.includes(id));
  const isRemoving = savedIds.some((id) => !chosen.includes(id));
  const [isConfirming, setIsConfirming] = useState(false);

  const toggle = (personId: string, isChosen: boolean): void => {
    setIsConfirming(false);
    setChosen(isChosen ? [...chosen, personId] : chosen.filter((id) => id !== personId));
  };

  const save = (): void => {
    if (isRemoving) {
      setIsConfirming(true);
      return;
    }
    onSave(chosen);
  };

  return (
    <section aria-labelledby={headingId} className="space-y-2">
      <h3 className="text-muted-foreground text-sm" id={headingId}>
        {t('title')}
      </h3>
      {review.approvers.length === 0 ? (
        <p className="text-sm">{t('none')}</p>
      ) : (
        <ul className="space-y-1">
          {review.approvers.map((approver) => (
            <li className="flex items-center justify-between gap-2 text-sm" key={approver.userId}>
              <span className="min-w-0 truncate">{approver.name}</span>
              <span className={PAGE_REVIEW_DECISION_TEXT_CLASS[approver.decision]}>
                {t(PAGE_REVIEW_DECISION_LABEL_KEY[approver.decision])}
                {approver.isByAgent ? ` · ${t('byAgent')}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
      {review.isProtected && <p className="text-muted-foreground text-xs">{t('protected')}</p>}
      {isWaitingForViewer && isOutdated && (
        <p className="text-warning text-sm" role="status">
          {t('outdated')}
        </p>
      )}
      {isWaitingForViewer && (
        <div className="flex justify-end gap-2">
          <Button
            disabled={isPending || isOutdated}
            onClick={() => onDecide(false)}
            size="sm"
            type="button"
            variant="outline"
          >
            {t('reject')}
          </Button>
          <Button disabled={isPending || isOutdated} onClick={() => onDecide(true)} size="sm" type="button">
            {t('approve')}
          </Button>
        </div>
      )}
      {review.canManage && (
        <fieldset className="space-y-2" disabled={isPending}>
          <legend className="text-muted-foreground mb-1 text-sm">{t('choose')}</legend>
          <div className="max-h-40 space-y-1 overflow-y-auto">
            {listChoosablePeople(personOptions, review.approvers).map((person) => (
              <div className="flex min-h-8 items-center gap-2" key={person.id}>
                <Checkbox
                  checked={chosen.includes(person.id)}
                  disabled={!chosen.includes(person.id) && chosen.length >= PAGE_APPROVERS_MAX}
                  id={`${fieldId}-${person.id}`}
                  onCheckedChange={(isChecked) => toggle(person.id, isChecked === true)}
                />
                <Label className="truncate" htmlFor={`${fieldId}-${person.id}`}>
                  {person.name}
                </Label>
              </div>
            ))}
          </div>
          <p className="text-muted-foreground text-xs">{t('hint')}</p>
          {isConfirming ? (
            <PagesReviewConfirm
              isPending={isPending}
              onCancel={() => setIsConfirming(false)}
              onConfirm={() => onSave(chosen)}
            />
          ) : (
            <div className="flex justify-end">
              <Button disabled={isPending || isUnchanged} onClick={save} size="sm" type="button">
                {t('save')}
              </Button>
            </div>
          )}
        </fieldset>
      )}
    </section>
  );
};
