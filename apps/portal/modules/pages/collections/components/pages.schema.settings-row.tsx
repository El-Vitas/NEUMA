'use client';

import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { FOCUS_RING_CLASS } from '@/shared/constants/ui.constants';

interface IProps {
  readonly icon?: ReactNode;
  readonly label: string;
  readonly onClick: () => void;
  readonly value?: ReactNode;
}

export const PagesSchemaSettingsRow = ({ icon, label, onClick, value }: IProps) => (
  <button
    className={cn(
      'hover:bg-muted flex min-h-11 w-full items-center gap-2 rounded-md px-2 text-left text-sm',
      FOCUS_RING_CLASS,
    )}
    onClick={onClick}
    type="button"
  >
    {icon !== undefined && <span className="text-muted-foreground shrink-0">{icon}</span>}
    <span className="text-foreground min-w-0 flex-1 truncate">{label}</span>
    {value !== undefined && <span className="text-muted-foreground shrink-0 truncate text-xs">{value}</span>}
    <ChevronRight aria-hidden="true" className="text-muted-foreground size-4 shrink-0" />
  </button>
);
