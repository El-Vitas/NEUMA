'use client';

import type { PageOptionColor, PagePropertyOption } from '@neuma/shared';
import { PAGE_OPTION_COLOR_VALUES } from '@neuma/shared';
import { Check, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { FOCUS_RING_CLASS } from '@/shared/constants/ui.constants';
import { readPageOptionColorClass } from '../lib/pages.option-color.lib';
import { canSchemaOptionBeRemoved } from '../lib/pages.schema-editing.lib';
import type { PageSchemaProperty } from '../types/pages.schema.types';
import type { PagesSchemaEditor } from '../types/pages.schema-editor.types';
import type { PagesSchemaSettingsRoute } from '../types/pages.schema-settings.types';
import { PagesPropertiesOptionChip } from './pages.properties.option-chip';

interface IProps {
  readonly editor: PagesSchemaEditor;
  readonly onGo: (route: PagesSchemaSettingsRoute) => void;
  readonly option: PagePropertyOption;
  readonly property: PageSchemaProperty;
}

export const PagesSchemaSettingsOption = ({ editor, onGo, option, property }: IProps) => {
  const t = useTranslations('pages.collection');
  const isRemovable = canSchemaOptionBeRemoved(property, option.id);

  const choose = (color: PageOptionColor): void => editor.changeOptionColor(property.key, option.id, color);

  return (
    <div className="space-y-3">
      <p className="px-2">
        <PagesPropertiesOptionChip option={option} />
      </p>
      <Input
        aria-label={t('optionName')}
        defaultValue={option.value}
        disabled={editor.isSaving}
        key={option.id}
        onBlur={(event) => editor.renameOption(property.key, option.id, event.target.value)}
      />
      <p className="text-muted-foreground px-2 text-xs">{t('renameOptionKeepsRows')}</p>
      <div className="border-border space-y-1 border-t pt-3">
        <p className="text-muted-foreground px-2 pb-1 text-xs tracking-wide uppercase">
          {t('optionColorFor', { option: option.value })}
        </p>
        {PAGE_OPTION_COLOR_VALUES.map((candidate) => (
          <button
            aria-pressed={candidate === option.color}
            className={cn(
              'hover:bg-muted flex min-h-11 w-full items-center gap-2 rounded-md px-2 text-left text-sm',
              FOCUS_RING_CLASS,
            )}
            disabled={editor.isSaving}
            key={candidate}
            onClick={() => choose(candidate)}
            type="button"
          >
            <span
              aria-hidden="true"
              className={cn('border-border/60 size-4 shrink-0 rounded-sm border', readPageOptionColorClass(candidate))}
            />
            <span className="text-foreground flex-1">{t(`colors.${candidate}`)}</span>
            {candidate === option.color && <Check aria-hidden="true" className="text-foreground size-4" />}
          </button>
        ))}
      </div>
      <div className="border-border border-t pt-3">
        <Button
          className="text-destructive hover:text-destructive min-h-11 w-full justify-start"
          disabled={editor.isSaving || !isRemovable}
          onClick={() => {
            editor.removeOption(property.key, option.id);
            onGo({ level: 'PROPERTY', propertyKey: property.key });
          }}
          type="button"
          variant="ghost"
        >
          <Trash2 aria-hidden="true" className="size-4" />
          {t('removeOption', { option: option.value })}
        </Button>
        {!isRemovable && <p className="text-muted-foreground px-2 pt-1 text-xs">{t('statusKeepsAnOptionPerGroup')}</p>}
      </div>
    </div>
  );
};
