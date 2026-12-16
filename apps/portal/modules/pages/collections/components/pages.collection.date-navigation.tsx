'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

interface IProps {
  readonly earlierLabel: string;
  readonly laterLabel: string;
  readonly onEarlier: () => void;
  readonly onLater: () => void;
  readonly onToday: () => void;
  readonly title: string;
  readonly todayLabel: string;
}

/** The way through time of a calendar or a timeline: a step back, a step forward, and back to today. */
export const PagesCollectionDateNavigation = ({
  earlierLabel,
  laterLabel,
  onEarlier,
  onLater,
  onToday,
  title,
  todayLabel,
}: IProps) => (
  <div className="flex items-center gap-1">
    <button
      aria-label={earlierLabel}
      className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-11 items-center justify-center rounded-md"
      onClick={onEarlier}
      type="button"
    >
      <ChevronLeft aria-hidden="true" className="size-4" />
    </button>
    <button
      aria-label={laterLabel}
      className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-11 items-center justify-center rounded-md"
      onClick={onLater}
      type="button"
    >
      <ChevronRight aria-hidden="true" className="size-4" />
    </button>
    <h3 className="text-foreground px-1 text-sm font-medium first-letter:uppercase">{title}</h3>
    <button
      className="text-muted-foreground hover:bg-muted hover:text-foreground ml-1 rounded-md px-2 py-1 text-xs"
      onClick={onToday}
      type="button"
    >
      {todayLabel}
    </button>
  </div>
);
