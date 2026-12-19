'use client';

import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { SIDEBAR_TREE_TOGGLE_COLUMN_CLASS } from '@/modules/portal/constants/sidebar.constants';
import { buildSidebarTreeIndent, shouldOfferPortalSidebarNextWindow } from '@/modules/portal/lib/portal.sidebar.lib';
import { FOCUS_RING_CLASS } from '@/shared/constants/ui.constants';

interface IProps {
  readonly bounds: { readonly hasNext: boolean; readonly hasPrevious: boolean };
  readonly depth: number;
  readonly direction: 'next' | 'previous';
  readonly isLoading: boolean;
  /** How many of these pages are loaded, to tell a list that is still arriving from one that is complete. */
  readonly loadedCount: number;
  readonly onLoad: () => void;
}

/** The end of a window of pages: pressing it reads the next one, or the one before. Nothing when none is left. */
export const SidebarPageTreeMore = ({ bounds, depth, direction, isLoading, loadedCount, onLoad }: IProps) => {
  const t = useTranslations('pages.treePanel');
  const isOffered =
    direction === 'previous'
      ? bounds.hasPrevious
      : shouldOfferPortalSidebarNextWindow(bounds.hasNext, loadedCount, isLoading);
  if (!isOffered) return null;
  const idleLabel = direction === 'next' ? t('showMore') : t('showPrevious');

  return (
    <li>
      <button
        className={cn(
          'text-sidebar-foreground/55 hover:text-sidebar-foreground flex min-h-11 w-full items-center pr-2 text-left text-xs',
          FOCUS_RING_CLASS,
        )}
        disabled={isLoading}
        onClick={onLoad}
        style={{ paddingLeft: `${buildSidebarTreeIndent(depth)}px` }}
        type="button"
      >
        <span aria-hidden="true" className={SIDEBAR_TREE_TOGGLE_COLUMN_CLASS} />
        <span className="flex items-center gap-2 px-1">
          {isLoading && <Loader2 aria-hidden="true" className="size-3 animate-spin" />}
          {isLoading ? t('loading') : idleLabel}
        </span>
      </button>
    </li>
  );
};
