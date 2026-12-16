'use client';

import { useTranslations } from 'next-intl';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/shared/components/ui/dropdown-menu';
import { usePagesEditorConversionRequest } from '../hooks/use.pages.editor.conversion';
import type { PageEditorBlockConversion } from '../types/pages.editor.convert.types';
import { PagesEditorTurnIntoConfirmDialog } from './pages.editor.turn-into.confirm.dialog';
import { PagesEditorTurnIntoItems } from './pages.editor.turn-into.items';

interface IProps {
  readonly conversions: readonly PageEditorBlockConversion[];
  readonly onConvert: (targetId: string) => void;
}

export const PagesEditorTurnIntoMenu = ({ conversions, onConvert }: IProps) => {
  const t = useTranslations('pages');
  const conversion = usePagesEditorConversionRequest(onConvert);
  if (conversions.length === 0) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            aria-label={t('turnInto')}
            className="text-foreground hover:bg-muted focus-visible:ring-ring min-h-11 min-w-11 px-3 text-xs focus-visible:ring-2 focus-visible:outline-none"
            type="button"
          >
            {t('turnInto')}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" onCloseAutoFocus={(event) => event.preventDefault()}>
          <PagesEditorTurnIntoItems conversions={conversions} onSelect={conversion.ask} />
        </DropdownMenuContent>
      </DropdownMenu>
      <PagesEditorTurnIntoConfirmDialog
        conversion={conversion.pending}
        onCancel={conversion.dismiss}
        onConfirm={conversion.confirm}
      />
    </>
  );
};
