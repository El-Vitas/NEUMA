'use client';

import { useTranslations } from 'next-intl';
import { useTransition } from 'react';
import { toast } from 'sonner';
import { callAction, isActionSuccess, readActionFailureReason } from '@/shared/lib/action-result';
import type { IconMutationResult } from '@/shared/types/icon-mutation.types';

export const useIconMutation = (onChanged: () => void, onClose: () => void): IconMutationResult => {
  const tErrors = useTranslations('errors');
  const [isPending, startTransition] = useTransition();

  const applyIconMutation = (mutate: () => Promise<unknown>, closeAfterChange: boolean): void => {
    startTransition(async () => {
      const result = await callAction(mutate);
      if (!isActionSuccess(result)) {
        toast.error(tErrors(`reasons.${readActionFailureReason(result)}`));
        return;
      }
      onChanged();
      if (closeAfterChange) onClose();
    });
  };

  const runIconMutation = (mutate: () => Promise<unknown>): void => applyIconMutation(mutate, true);

  const runIconMutationKeepingOpen = (mutate: () => Promise<unknown>): void => applyIconMutation(mutate, false);

  return { isPending, runIconMutation, runIconMutationKeepingOpen };
};
