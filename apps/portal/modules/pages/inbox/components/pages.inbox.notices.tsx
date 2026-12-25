'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { Checkbox } from '@/shared/components/ui/checkbox';
import { Label } from '@/shared/components/ui/label';

interface IProps {
  readonly isDisabled: boolean;
  readonly isEnabled: boolean;
  readonly onChange: (isEnabled: boolean) => void;
}

export const PagesInboxNotices = ({ isDisabled, isEnabled, onChange }: IProps) => {
  const t = useTranslations('pages.inbox');
  const fieldId = useId();

  return (
    <div className="border-border flex min-h-11 items-center gap-2 border-t px-3">
      <Checkbox
        checked={isEnabled}
        disabled={isDisabled}
        id={fieldId}
        onCheckedChange={(isChecked) => onChange(isChecked === true)}
      />
      <Label htmlFor={fieldId}>{t('notices')}</Label>
    </div>
  );
};
