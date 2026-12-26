'use client';

import { Ellipsis } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover';

interface IProps {
  readonly children: ReactNode;
}

/**
 * The controls stay the same icon buttons, each with its own dialog; here they are laid out as
 * rows that show the name they already announce, so they cannot drift apart from it.
 */
export const PagesHeaderMoreMenu = ({ children }: IProps) => {
  const t = useTranslations('pages');

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          aria-label={t('moreActions')}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring flex min-h-11 min-w-11 items-center justify-center transition-colors focus-visible:ring-2 focus-visible:outline-none"
          title={t('moreActions')}
          type="button"
        >
          <Ellipsis aria-hidden="true" className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="divide-border max-h-(--radix-popover-content-available-height) w-64 divide-y overflow-y-auto p-1 [&_button]:flex [&_button]:min-h-11 [&_button]:w-full [&_button]:flex-row [&_button]:items-center [&_button]:justify-start [&_button]:gap-3 [&_button]:px-3 [&_button]:text-sm [&_button]:after:content-[attr(aria-label)]"
      >
        {children}
      </PopoverContent>
    </Popover>
  );
};
