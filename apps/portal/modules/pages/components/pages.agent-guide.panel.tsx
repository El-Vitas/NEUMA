'use client';

import { BookMarked } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/shared/components/ui/popover';
import { PagesAgentGuidesPanelSummary } from './pages.agent-guides.panel.summary';

interface IProps {
  /** Guides steer agents, so only an administrator gets the control. */
  readonly canManage?: boolean;
  readonly initialSummary?: null | string;
  readonly pageId: string;
  readonly spaceId: string;
}

export const PagesAgentGuidePanel = ({ canManage = false, initialSummary, pageId, spaceId }: IProps) => {
  const t = useTranslations('pages.agentGuides');

  if (!canManage) return null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          aria-label={t('mark')}
          className={cn(
            'hover:text-foreground focus-visible:ring-ring flex min-h-11 min-w-11 items-center justify-center transition-colors focus-visible:ring-2 focus-visible:outline-none',
            initialSummary ? 'text-primary' : 'text-muted-foreground',
          )}
          title={t('mark')}
          type="button"
        >
          <BookMarked aria-hidden="true" className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-2rem))] space-y-3">
        <PopoverHeader>
          <PopoverTitle>{t('mark')}</PopoverTitle>
        </PopoverHeader>
        <p className="text-muted-foreground text-sm">{t('markHelp')}</p>
        <PagesAgentGuidesPanelSummary initialSummary={initialSummary} pageId={pageId} spaceId={spaceId} />
      </PopoverContent>
    </Popover>
  );
};
