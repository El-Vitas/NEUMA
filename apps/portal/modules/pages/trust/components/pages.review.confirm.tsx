'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/components/ui/button';

interface IProps {
  readonly isPending: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

/** Said before taking approvers off, since the page can then be edited with nobody's approval. */
export const PagesReviewConfirm = ({ isPending, onCancel, onConfirm }: IProps) => {
  const t = useTranslations('pages.review');

  return (
    <div className="space-y-2" role="alert">
      <p className="text-destructive text-sm">{t('removeWarning')}</p>
      <div className="flex justify-end gap-2">
        <Button disabled={isPending} onClick={onCancel} size="sm" type="button" variant="outline">
          {t('cancel')}
        </Button>
        <Button disabled={isPending} onClick={onConfirm} size="sm" type="button" variant="destructive">
          {t('removeConfirm')}
        </Button>
      </div>
    </div>
  );
};
