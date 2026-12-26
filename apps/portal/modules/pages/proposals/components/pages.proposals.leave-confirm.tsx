'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/components/ui/button';

interface IProps {
  readonly onDiscard: () => void;
  readonly onKeep: () => void;
}

export const PagesProposalLeaveConfirm = ({ onDiscard, onKeep }: IProps) => {
  const t = useTranslations('pages.proposals');

  return (
    <div
      className="border-warning/30 bg-warning/10 space-y-2 border p-3"
      // Dismissing with the dialog scrolled down would otherwise leave the question out of sight.
      ref={(element) => element?.scrollIntoView({ block: 'nearest' })}
      role="alert"
    >
      <p className="text-sm">{t('leaveWarning')}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button onClick={onDiscard} size="sm" type="button" variant="outline">
          {t('discardWriting')}
        </Button>
        <Button onClick={onKeep} size="sm" type="button">
          {t('keepWriting')}
        </Button>
      </div>
    </div>
  );
};
