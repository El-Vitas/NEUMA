'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { PAGE_ICON_SYMBOL_GRID_STEP } from '../constants/pages.icon.constants';
import type { PageIconColor } from '../types/pages.icon.types';
import { PagesIconSymbol } from './pages.icon.symbol';

interface IProps {
  readonly color: PageIconColor;
  readonly disabled?: boolean;
  readonly names: readonly string[];
  readonly onChoose: (name: string) => void;
}

/**
 * Each symbol is fetched when drawn, so the grid grows as its end is reached instead of requesting ~2000 files at once.
 * Render it with a key tied to the search so a new search resets the scroll depth.
 */
export const PagesIconSymbolsGrid = ({ color, disabled = false, names, onChoose }: IProps) => {
  const t = useTranslations('pages.icon');
  const [shownCount, setShownCount] = useState(PAGE_ICON_SYMBOL_GRID_STEP);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const end = endRef.current;
    if (end === null) return;

    const watcher = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setShownCount((current) => Math.min(current + PAGE_ICON_SYMBOL_GRID_STEP, names.length));
      }
    });
    watcher.observe(end);
    return () => watcher.disconnect();
  }, [names.length]);

  return (
    <fieldset aria-label={t('chooseSymbol')} className="mt-2 max-h-48 w-full overflow-y-auto border-0 p-0">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1">
        {names.slice(0, shownCount).map((name) => (
          <button
            aria-label={name}
            className="hover:bg-muted focus-visible:ring-ring flex aspect-square min-h-11 w-full items-center justify-center text-base focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50"
            disabled={disabled}
            key={name}
            onClick={() => onChoose(name)}
            type="button"
          >
            <PagesIconSymbol className="size-5" color={color} name={name} />
          </button>
        ))}
      </div>
      <div aria-hidden="true" ref={endRef} />
    </fieldset>
  );
};
