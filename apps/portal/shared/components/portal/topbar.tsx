'use client';

import { Menu, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { FOCUS_RING_CLASS } from '@/shared/constants/ui.constants';

interface TopbarProps {
  onMenuClick?: () => void;
  onSearchClick: () => void;
}

export const Topbar = ({ onMenuClick, onSearchClick }: TopbarProps) => {
  const t = useTranslations('common');
  const navigation = useTranslations('navigation');

  return (
    <header className="border-border bg-background sticky top-0 z-30 flex h-14 items-center gap-4 border-b px-4 sm:px-6">
      <button
        aria-label={t('menu')}
        className={`text-muted-foreground hover:bg-accent hover:text-foreground flex size-11 items-center justify-center rounded-none lg:hidden ${FOCUS_RING_CLASS}`}
        onClick={onMenuClick}
        type="button"
      >
        <Menu aria-hidden="true" className="size-5" />
      </button>

      <div className="ml-auto flex items-center gap-2">
        <button
          aria-label={navigation('search')}
          className={`text-muted-foreground hover:bg-accent hover:text-foreground flex min-h-11 items-center gap-2 px-3 ${FOCUS_RING_CLASS}`}
          onClick={onSearchClick}
          type="button"
        >
          <Search aria-hidden="true" className="size-4" />
          <span className="hidden text-sm sm:inline">{navigation('search')}</span>
          <kbd className="border-border text-muted-foreground hidden border px-1.5 py-0.5 text-[11px] md:inline">
            ⌘K
          </kbd>
        </button>
      </div>
    </header>
  );
};
