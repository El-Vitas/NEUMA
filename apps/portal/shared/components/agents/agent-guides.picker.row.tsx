'use client';

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { AgentGuideChoice } from '@/shared/types/agent-guides.types';

interface IProps {
  readonly choice: AgentGuideChoice;
  readonly onRemove: (guideId: string) => void;
}

export const AgentGuidesPickerRow = ({ choice, onRemove }: IProps) => {
  const t = useTranslations('agentGuidesPicker');
  const title = choice.guide?.title ?? t('unavailable');

  return (
    <li className="flex items-center justify-between gap-2 py-1 pl-3">
      <div className="min-w-0 py-1 text-sm wrap-anywhere">
        <p>{title}</p>
        <p className="text-muted-foreground text-xs">{choice.guide?.summary ?? t('unavailableHelp')}</p>
      </div>
      <button
        aria-label={t('remove', { title })}
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring flex size-11 shrink-0 items-center justify-center transition-colors focus-visible:ring-2 focus-visible:outline-none"
        onClick={() => onRemove(choice.id)}
        type="button"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </li>
  );
};
