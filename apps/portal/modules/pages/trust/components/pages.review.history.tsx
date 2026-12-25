'use client';

import type { PageReviewEvent } from '@neuma/shared';
import { useFormatter, useTranslations } from 'next-intl';
import { useId } from 'react';
import { APP_TIME_ZONE } from '@/shared/constants/date.constants';
import { PAGE_REVIEW_EVENT_LABEL_KEY } from '../constants/pages.verification.constants';

interface IProps {
  readonly events: readonly PageReviewEvent[];
}

export const PagesReviewHistory = ({ events }: IProps) => {
  const t = useTranslations('pages.review');
  const format = useFormatter();
  const headingId = useId();

  if (events.length === 0) return null;
  return (
    <section aria-labelledby={headingId} className="space-y-1">
      <h3 className="text-muted-foreground text-sm" id={headingId}>
        {t('history')}
      </h3>
      <ul className="max-h-32 space-y-1 overflow-y-auto text-xs">
        {events.map((event) => (
          <li key={event.id}>
            <p>
              {t(PAGE_REVIEW_EVENT_LABEL_KEY[event.kind], {
                name: event.actorName,
                people: event.approverNames.join(', '),
              })}
              {event.isByAgent ? ` · ${t('byAgent')}` : ''}
            </p>
            <time className="text-muted-foreground" dateTime={event.createdAt}>
              {format.dateTime(new Date(event.createdAt), {
                dateStyle: 'medium',
                timeStyle: 'short',
                timeZone: APP_TIME_ZONE,
              })}
            </time>
          </li>
        ))}
      </ul>
    </section>
  );
};
