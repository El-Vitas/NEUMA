'use client';

import type { ReviewPendingItem } from '@neuma/shared';
import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { PagesInboxPendingItem } from './pages.inbox.pending.item';

interface IProps {
  readonly items: readonly ReviewPendingItem[];
  readonly onOpen: () => void;
}

export const PagesInboxPending = ({ items, onOpen }: IProps) => {
  const t = useTranslations('pages.inbox');
  const headingId = useId();

  if (items.length === 0) return null;
  return (
    <section aria-labelledby={headingId}>
      <h3 className="text-muted-foreground border-border border-b px-3 py-2 text-xs font-medium" id={headingId}>
        {t('pendingTitle', { count: items.length })}
      </h3>
      <ul className="max-h-40 overflow-y-auto">
        {items.map((item) => (
          <PagesInboxPendingItem item={item} key={`${item.kind}-${item.proposalId ?? item.pageId}`} onOpen={onOpen} />
        ))}
      </ul>
    </section>
  );
};
