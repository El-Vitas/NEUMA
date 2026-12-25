'use client';

import { useTranslations } from 'next-intl';

interface IProps {
  readonly after: string;
  readonly before: string;
  readonly heading: string;
  readonly isConflicting?: boolean;
}

export const PagesProposalDifference = ({ after, before, heading, isConflicting = false }: IProps) => {
  const t = useTranslations('pages.proposals');

  return (
    <li className="space-y-1 text-sm">
      <p className="text-muted-foreground text-xs">
        {heading}
        {isConflicting && <span className="text-warning"> · {t('conflicting')}</span>}
      </p>
      <div className="grid gap-1 sm:grid-cols-2">
        <div className="bg-muted min-w-0 p-2">
          <span className="text-muted-foreground block text-xs">{t('now')}</span>
          <p className="wrap-break-word whitespace-pre-wrap">{before}</p>
        </div>
        <div className="border-success min-w-0 border-l-2 p-2">
          <span className="text-muted-foreground block text-xs">{t('proposed')}</span>
          <p className="wrap-break-word whitespace-pre-wrap">{after}</p>
        </div>
      </div>
    </li>
  );
};
