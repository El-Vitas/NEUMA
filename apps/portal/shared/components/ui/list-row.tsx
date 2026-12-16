import type { ReactNode } from 'react';
import { Link } from '@/i18n/navigation';

interface IProps {
  readonly href: string;
  readonly secondary: ReactNode;
  readonly title: string;
  readonly trailing?: ReactNode;
}

const ListRow = ({ href, secondary, title, trailing }: IProps) => (
  <li>
    <Link
      className="group bg-surface hover:bg-surface-container-low focus-visible:ring-ring flex min-h-16 flex-col items-start justify-between gap-2 px-4 py-3 transition-colors focus-visible:ring-2 focus-visible:outline-none sm:min-h-20 sm:flex-row sm:items-center sm:gap-6 sm:px-6 sm:py-4"
      href={href}
    >
      <span className="w-full min-w-0 sm:w-auto">
        <span className="text-foreground group-hover:text-primary block truncate text-base font-semibold sm:text-lg">
          {title}
        </span>
        <span className="text-muted-foreground mt-1 block text-sm">{secondary}</span>
      </span>
      {trailing}
    </Link>
  </li>
);

export { ListRow };
