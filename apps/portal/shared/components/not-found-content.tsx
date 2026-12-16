import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Button } from '@/shared/components/ui/button';
import { ROUTES } from '@/shared/routes/constants/routes.constants';

export const NotFoundContent = async () => {
  const t = await getTranslations('errors');

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col items-center justify-center gap-4 px-4">
      <h1 className="text-center text-2xl font-semibold">{t('notFoundTitle')}</h1>
      <p className="text-muted-foreground max-w-prose text-center text-sm">{t('notFoundBody')}</p>
      <Button asChild>
        <Link href={ROUTES.PORTAL}>{t('goHome')}</Link>
      </Button>
    </div>
  );
};
