'use client';

import { AGENT_GUIDE_SUMMARY_MAX_LENGTH } from '@neuma/shared';
import { useTranslations } from 'next-intl';
import { useId, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/shared/components/ui/button';
import { callAction, isActionSuccess } from '@/shared/lib/action-result';
import { setPageAgentGuideAction } from '../server/actions/pages.agent-guides.actions';

interface IProps {
  readonly initialSummary?: null | string;
  readonly pageId: string;
  readonly spaceId: string;
}

export const PagesAgentGuidesPanelSummary = ({ initialSummary, pageId, spaceId }: IProps) => {
  const t = useTranslations('pages.agentGuides');
  const [isPending, startTransition] = useTransition();
  const [summary, setSummary] = useState(initialSummary ?? '');
  const summaryId = useId();

  const save = (): void => {
    startTransition(async () => {
      const result = await callAction(() => setPageAgentGuideAction({ pageId, spaceId, summary }));
      if (!isActionSuccess(result)) {
        toast.error(t('error'));
        return;
      }
      toast.success(t('saved'));
    });
  };

  return (
    <div className="space-y-1">
      <label className="text-sm font-medium" htmlFor={summaryId}>
        {t('summaryLabel')}
      </label>
      <input
        className="border-input bg-background min-h-11 w-full border px-2 text-sm"
        disabled={isPending}
        id={summaryId}
        maxLength={AGENT_GUIDE_SUMMARY_MAX_LENGTH}
        onChange={(event) => setSummary(event.target.value)}
        placeholder={t('summaryPlaceholder')}
        value={summary}
      />
      <div className="flex items-center justify-between gap-2">
        <p className="text-muted-foreground text-xs">
          {t('count', { count: summary.length, max: AGENT_GUIDE_SUMMARY_MAX_LENGTH })}
        </p>
        <Button className="min-h-11" disabled={isPending} onClick={save} size="sm" type="button">
          {summary.trim() === '' && initialSummary ? t('unmark') : t('saveGuide')}
        </Button>
      </div>
    </div>
  );
};
