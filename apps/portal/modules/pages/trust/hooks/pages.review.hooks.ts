'use client';

import type { PageReview, PageReviewEvent } from '@neuma/shared';
import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { callAction, isActionSuccess } from '@/shared/lib/action-result';
import { isReviewedPageNotOnScreen } from '../lib/pages.review.lib';
import {
  decidePageApprovalAction,
  readPageReviewAction,
  setPageApproversAction,
} from '../server/actions/pages.review.actions';
import type { PageReviewState, UsePageReviewInput } from '../types/pages.verification.types';

/** The approvers of a page, asked for when its panel opens and replaced by the answer of every change. */
export const usePageReview = (input: UsePageReviewInput) => {
  const { onVerificationChange, pageId, shownAt, shownTitle, spaceId } = input;
  const t = useTranslations('pages.review');
  const [review, setReview] = useState<PageReview | null>(null);
  const [history, setHistory] = useState<readonly PageReviewEvent[]>([]);
  const [isOutdated, setIsOutdated] = useState(false);
  const [isPending, startTransition] = useTransition();

  const run = (
    request: () => Promise<unknown>,
    onData: (state: PageReviewState) => void,
    failure: string,
    onFailure?: () => void,
  ): void => {
    startTransition(async () => {
      const result = await callAction(request);
      if (!isActionSuccess<PageReviewState>(result)) {
        toast.error(failure);
        onFailure?.();
        return;
      }
      setHistory(result.data.history);
      setReview(result.data.review);
      onVerificationChange(result.data.verification);
      onData(result.data);
    });
  };

  const load = (): void =>
    run(
      () => readPageReviewAction({ pageId, spaceId }),
      (state) => setIsOutdated(isReviewedPageNotOnScreen({ shownAt, shownTitle }, state)),
      t('loadError'),
    );

  const save = (approverIds: readonly string[]): void =>
    run(
      () => setPageApproversAction({ approverIds: [...approverIds], pageId, spaceId }),
      () => undefined,
      t('saveError'),
      load,
    );

  const decide = (isAccepted: boolean): void => {
    if (review === null) return;
    const { revision } = review;
    run(
      () => decidePageApprovalAction({ accepted: isAccepted, pageId, revision, spaceId }),
      () => undefined,
      t('decideError'),
      load,
    );
  };

  return { decide, history, isOutdated, isPending, load, review, save };
};
