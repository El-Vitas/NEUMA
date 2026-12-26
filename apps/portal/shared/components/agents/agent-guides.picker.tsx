'use client';

import { AGENT_GUIDE_ATTACHMENT_MAX } from '@neuma/shared';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { cn } from '@/lib/utils';
import { FOCUS_RING_CLASS } from '@/shared/constants/ui.constants';
import { splitAgentGuides } from '@/shared/lib/agent-guides.lib';
import type { AgentGuideOption } from '@/shared/types/agent-guides.types';
import { AgentGuidesPickerRow } from './agent-guides.picker.row';
import { AgentGuidesPickerSearch } from './agent-guides.picker.search';

interface IProps {
  readonly guideIds: readonly string[];
  readonly onToggle: (guideId: string, isChosen: boolean) => void;
  readonly options: readonly AgentGuideOption[];
}

export const AgentGuidesPicker = ({ guideIds, onToggle, options }: IProps) => {
  const t = useTranslations('agentGuidesPicker');
  const countRef = useRef<HTMLParagraphElement>(null);
  const { chosen, offered } = splitAgentGuides(options, guideIds);
  const remaining = AGENT_GUIDE_ATTACHMENT_MAX - chosen.length;

  /** The button that had the focus is gone or disabled by then, which would drop the focus to the page. */
  const focusCount = (): void => countRef.current?.focus();

  const remove = (guideId: string): void => {
    onToggle(guideId, false);
    focusCount();
  };

  if (options.length === 0 && chosen.length === 0) return null;

  return (
    <div className="space-y-2">
      <p
        aria-live="polite"
        className={cn('text-muted-foreground text-xs outline-none', FOCUS_RING_CLASS)}
        ref={countRef}
        tabIndex={-1}
      >
        {t('count', { count: chosen.length, max: AGENT_GUIDE_ATTACHMENT_MAX })}
      </p>
      {/* Above the list: the search hangs from its button, which a growing list would push off the screen. */}
      {options.length > 0 && (
        <AgentGuidesPickerSearch
          offered={offered}
          onChoose={(guideId) => onToggle(guideId, true)}
          onCloseFull={focusCount}
          remaining={remaining}
        />
      )}
      {remaining <= 0 && (
        <p className="text-muted-foreground text-xs">{t('full', { max: AGENT_GUIDE_ATTACHMENT_MAX })}</p>
      )}
      {chosen.length > 0 && (
        <ul className="divide-border border-border divide-y border">
          {chosen.map((choice) => (
            <AgentGuidesPickerRow choice={choice} key={choice.id} onRemove={remove} />
          ))}
        </ul>
      )}
    </div>
  );
};
