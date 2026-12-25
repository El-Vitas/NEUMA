'use client';

import type { PageReview, PageReviewEvent } from '@neuma/shared';
import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { callAction, isActionSuccess } from '@/shared/lib/action-result';
import {
  decidePageApprovalAction,
  readPageReviewAction,
  setPageApproversAction,
} from '../server/actions/pages.review.actions';
import type { PageReviewState, UsePageReviewInput } from '../types/pages.verification.types';

/** The approvers of a page, asked for when its panel opens and replaced by the answer of every change. */
export const usePageReview = ({ onVerificationChange, pageId, spaceId }: UsePageReviewInput) => {
  const t = useTranslations('pages.review');
  const [review, setReview] = useState<PageReview | null>(null);
  const [history, setHistory] = useState<readonly PageReviewEvent[]>([]);
  const [isPending, startTransition] = useTransition();

  const run = (request: () => Promise<unknown>, failure: string): void => {
    startTransition(async () => {
      const result = await callAction(request);
      if (!isActionSuccess<PageReviewState>(result)) {
        toast.error(failure);
        return;
      }
      setHistory(result.data.history);
      setReview(result.data.review);
      onVerificationChange(result.data.verification);
    });
  };

  const load = (): void => run(() => readPageReviewAction({ pageId, spaceId }), t('loadError'));

  const save = (approverIds: readonly string[]): void =>
    run(() => setPageApproversAction({ approverIds: [...approverIds], pageId, spaceId }), t('saveError'));

  const decide = (isAccepted: boolean): void => {
    if (review === null) return;
    const { revision } = review;
    run(() => decidePageApprovalAction({ accepted: isAccepted, pageId, revision, spaceId }), t('decideError'));
  };

  return { decide, history, isPending, load, review, save };
};
