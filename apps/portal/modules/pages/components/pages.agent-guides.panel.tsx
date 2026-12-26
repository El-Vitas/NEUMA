'use client';

import type { AgentRulesPageScope } from '@neuma/shared';
import { BookPlus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/shared/components/ui/popover';
import { callAction, isActionSuccess } from '@/shared/lib/action-result';
import type { AgentGuideOption } from '@/shared/types/agent-guides.types';
import { listAgentGuidesAction } from '../server/actions/pages.agent-guides.actions';
import { PagesAgentGuidesPanelPicker } from './pages.agent-guides.panel.picker';

interface IProps {
  /** Guides steer agents, so only an administrator gets the control. */
  readonly canManage?: boolean;
  readonly initialGuideIds?: null | readonly string[];
  readonly initialScope?: AgentRulesPageScope | null;
  readonly pageId: string;
  readonly spaceId: string;
}

export const PagesAgentGuidesPanel = ({
  canManage = false,
  initialGuideIds,
  initialScope,
  pageId,
  spaceId,
}: IProps) => {
  const t = useTranslations('pages.agentGuides');
  const [, startTransition] = useTransition();
  const [options, setOptions] = useState<null | readonly AgentGuideOption[]>(null);

  const [hasFailed, setHasFailed] = useState(false);

  const loadOptions = (isOpen: boolean): void => {
    if (!isOpen) return;
    setHasFailed(false);
    startTransition(async () => {
      const result = await callAction(() => listAgentGuidesAction({ pageId, spaceId }));
      if (!isActionSuccess<readonly AgentGuideOption[]>(result)) {
        setHasFailed(true);
        return;
      }
      setOptions(result.data.filter((option) => option.id !== pageId));
    });
  };

  if (!canManage) return null;

  return (
    <Popover onOpenChange={loadOptions}>
      <PopoverTrigger asChild>
        <button
          aria-label={t('title')}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring flex min-h-11 min-w-11 items-center justify-center transition-colors focus-visible:ring-2 focus-visible:outline-none"
          title={t('title')}
          type="button"
        >
          <BookPlus aria-hidden="true" className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="max-h-(--radix-popover-content-available-height) w-[min(24rem,calc(100vw-2rem))] space-y-4 overflow-y-auto"
      >
        <PopoverHeader>
          <PopoverTitle>{t('title')}</PopoverTitle>
        </PopoverHeader>
        <p className="text-muted-foreground text-sm">{t('help')}</p>
        {options === null ? (
          <output className="text-muted-foreground block text-sm">{hasFailed ? t('error') : t('loading')}</output>
        ) : (
          <PagesAgentGuidesPanelPicker
            initialGuideIds={initialGuideIds}
            initialScope={initialScope}
            options={options}
            pageId={pageId}
            spaceId={spaceId}
          />
        )}
      </PopoverContent>
    </Popover>
  );
};
