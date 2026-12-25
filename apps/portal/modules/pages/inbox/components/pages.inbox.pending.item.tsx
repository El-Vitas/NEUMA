'use client';

import type { ReviewPendingItem } from '@neuma/shared';
import Link from 'next/link';
import { useFormatter, useNow, useTranslations } from 'next-intl';
import { ROUTES } from '@/shared/routes/constants/routes.constants';
import { REVIEW_PENDING_LABEL_KEY } from '../constants/pages.inbox.constants';

interface IProps {
  readonly item: ReviewPendingItem;
  readonly onOpen: () => void;
}

export const PagesInboxPendingItem = ({ item, onOpen }: IProps) => {
  const t = useTranslations('pages.inbox');
  const format = useFormatter();
  const now = useNow();

  return (
    <li>
      <Link
        className="border-border hover:bg-accent/60 focus-visible:bg-accent/60 flex min-h-11 w-full flex-col gap-0.5 border-b px-3 py-2 text-sm focus-visible:outline-none"
        href={ROUTES.PORTAL_SPACE_PAGE(item.spaceId, item.pageId)}
        onClick={onOpen}
      >
        <span className="font-medium">{t(REVIEW_PENDING_LABEL_KEY[item.kind], { label: item.label })}</span>
        <span className="text-muted-foreground flex justify-between gap-2 text-xs">
          <span className="truncate">
            {t('inPage', { page: item.pageTitle === '' ? t('untitledPage') : item.pageTitle })}
          </span>
          <span className={item.isOverdue ? 'text-destructive shrink-0' : 'shrink-0'}>
            {format.relativeTime(new Date(item.since), now)}
            {item.isOverdue && ` · ${t('overdue')}`}
          </span>
        </span>
      </Link>
    </li>
  );
};
