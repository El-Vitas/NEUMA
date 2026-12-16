import type { LucideIcon } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { FOCUS_RING_CLASS } from '@/shared/constants/ui.constants';

interface IProps {
  readonly icon: LucideIcon;
  readonly title: string;
  readonly description: string;
  readonly href: string;
}

export const PortalEntryCard = ({ icon: Icon, title, description, href }: IProps) => {
  return (
    <Link
      className={`border-border bg-card hover:border-primary/40 hover:bg-primary/5 flex min-h-11 flex-col gap-2 border p-6 shadow-sm transition-colors ${FOCUS_RING_CLASS}`}
      href={href}
    >
      <span className="font-display text-foreground flex items-center gap-3 text-lg font-semibold">
        <Icon aria-hidden="true" className="text-primary size-5" />
        {title}
      </span>
      <span className="text-muted-foreground text-sm">{description}</span>
    </Link>
  );
};
