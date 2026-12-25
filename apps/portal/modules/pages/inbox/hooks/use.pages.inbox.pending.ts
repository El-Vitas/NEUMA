'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { callAction, hasActionError, isActionSuccess } from '@/shared/lib/action-result';
import { readPendingReviewsAction, setReviewNoticesAction } from '../server/actions/pages.inbox.actions';
import type { PendingReviewsState } from '../types/pages.inbox.types';

/** What waits for the person, asked for each time the bell opens. */
export const usePagesInboxPending = () => {
  const t = useTranslations('pages.inbox');
  const [pending, setPending] = useState<PendingReviewsState | null>(null);
  const [isSaving, startTransition] = useTransition();

  const load = (): void => {
    startTransition(async () => {
      const result = await callAction(() => readPendingReviewsAction({}));
      if (!isActionSuccess<PendingReviewsState>(result)) {
        toast.error(t('pendingFailed'));
        return;
      }
      setPending(result.data);
    });
  };

  const setNotices = (isEnabled: boolean): void => {
    startTransition(async () => {
      const result = await callAction(() => setReviewNoticesAction({ enabled: isEnabled }));
      if (hasActionError(result)) {
        toast.error(t('noticesFailed'));
        return;
      }
      setPending((previous) => previous && { ...previous, areNoticesEnabled: isEnabled });
    });
  };

  return { isSaving, load, pending, setNotices };
};
