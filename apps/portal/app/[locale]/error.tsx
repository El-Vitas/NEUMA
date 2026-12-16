'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Button } from '@/shared/components/ui/button';
import { ROUTES } from '@/shared/routes/constants/routes.constants';

interface IProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

/** Shows the digest instead of the exception message, which is written for developers. */
const LocaleErrorPage = ({ error, reset }: IProps) => {
  const t = useTranslations('errors');

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col items-center justify-center gap-4 px-4">
      <h1 className="text-center text-2xl font-semibold">{t('pageTitle')}</h1>
      <p className="text-muted-foreground max-w-prose text-center text-sm">{t('pageBody')}</p>
      <div className="flex items-center gap-2">
        <Button onClick={reset} type="button">
          {t('retry')}
        </Button>
        <Button asChild variant="outline">
          <Link href={ROUTES.PORTAL}>{t('goHome')}</Link>
        </Button>
      </div>
      {error.digest === undefined ? null : (
        <p className="text-muted-foreground/70 text-xs">{`${t('reference')}: ${error.digest}`}</p>
      )}
    </div>
  );
};

export default LocaleErrorPage;
