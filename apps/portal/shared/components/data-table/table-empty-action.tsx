import { useTranslations } from 'next-intl';
import { Link } from '../../../i18n/navigation';

interface IProps {
  readonly isEmpty: boolean;
  readonly hasActiveFilter: boolean;
  readonly clearHref: string;
  readonly createHref: string;
  readonly createLabel: string;
}

export const TableEmptyAction = ({ isEmpty, hasActiveFilter, clearHref, createHref, createLabel }: IProps) => {
  const t = useTranslations('common');
  if (!isEmpty) return null;

  if (hasActiveFilter) {
    return (
      <Link
        className="border-border bg-background text-foreground hover:bg-accent inline-flex items-center gap-2 border px-4 py-2 text-sm font-medium"
        href={clearHref}
      >
        {t('resetFilters')}
      </Link>
    );
  }

  return (
    <Link
      className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium"
      href={createHref}
    >
      {createLabel}
    </Link>
  );
};
