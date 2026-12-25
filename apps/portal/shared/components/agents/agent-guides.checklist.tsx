'use client';

import { AGENT_GUIDE_ATTACHMENT_MAX } from '@neuma/shared';
import { useId } from 'react';
import { Checkbox } from '@/shared/components/ui/checkbox';
import type { AgentGuideOption } from '@/shared/types/agent-guides.types';

interface IProps {
  readonly guideIds: readonly string[];
  readonly onToggle: (guideId: string, isChosen: boolean) => void;
  readonly options: readonly AgentGuideOption[];
}

export const AgentGuidesChecklist = ({ guideIds, onToggle, options }: IProps) => {
  const fieldId = useId();
  const isFull = guideIds.length >= AGENT_GUIDE_ATTACHMENT_MAX;

  return (
    <ul className="max-h-48 space-y-1 overflow-y-auto">
      {options.map((option) => (
        <li key={option.id}>
          <div className="flex min-h-11 items-center gap-2 text-sm">
            <Checkbox
              checked={guideIds.includes(option.id)}
              disabled={isFull && !guideIds.includes(option.id)}
              id={`${fieldId}-${option.id}`}
              onCheckedChange={(checked) => onToggle(option.id, checked === true)}
            />
            <label htmlFor={`${fieldId}-${option.id}`}>
              {option.title}
              <span className="text-muted-foreground block text-xs">{option.summary}</span>
            </label>
          </div>
        </li>
      ))}
    </ul>
  );
};
