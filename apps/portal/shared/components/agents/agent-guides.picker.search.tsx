'use client';

import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/shared/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover';
import { findAgentGuides } from '@/shared/lib/agent-guides.lib';
import type { AgentGuideOption } from '@/shared/types/agent-guides.types';

interface IProps {
  readonly offered: readonly AgentGuideOption[];
  readonly onChoose: (guideId: string) => void;
  /** Called when it closes at the limit, with its own button disabled. */
  readonly onCloseFull: () => void;
  readonly remaining: number;
}

export const AgentGuidesPickerSearch = ({ offered, onChoose, onCloseFull, remaining }: IProps) => {
  const t = useTranslations('agentGuidesPicker');
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const isFull = remaining <= 0;

  const changeOpen = (willOpen: boolean): void => {
    setIsOpen(willOpen);
    setQuery('');
  };

  /** Stays open to add several in a row, until the last one that fits. */
  const choose = (guideId: string): void => {
    onChoose(guideId);
    changeOpen(remaining > 1);
  };

  const placeFocus = (event: Event): void => {
    if (!isFull) return;
    event.preventDefault();
    onCloseFull();
  };

  return (
    <Popover onOpenChange={changeOpen} open={isOpen}>
      <PopoverTrigger asChild>
        <Button className="min-h-11" disabled={isFull} size="sm" type="button" variant="outline">
          <Plus aria-hidden="true" />
          {t('add')}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(24rem,calc(100vw-2rem))] p-0" onCloseAutoFocus={placeFocus}>
        {/* cmdk names the input after this label and ignores an aria-label on it. */}
        <Command label={t('searchPlaceholder')} shouldFilter={false}>
          <CommandInput onValueChange={setQuery} placeholder={t('searchPlaceholder')} value={query} />
          <CommandList label={t('results')}>
            <CommandEmpty>{offered.length === 0 ? t('allChosen') : t('noMatches')}</CommandEmpty>
            {findAgentGuides(offered, query).map((guide) => (
              <CommandItem className="min-h-11" key={guide.id} onSelect={() => choose(guide.id)} value={guide.id}>
                <span className="min-w-0 wrap-anywhere">
                  {guide.title}
                  <span className="text-muted-foreground block text-xs">{guide.summary}</span>
                </span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};
