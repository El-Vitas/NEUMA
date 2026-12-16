import { cn } from '@/lib/utils';
import { BRAND_NAME } from '@/shared/constants/brand.constants';

interface IProps {
  className?: string;
}

export const BrandMark = ({ className }: IProps) => (
  <span
    className={cn(
      'bg-sidebar-primary/20 text-sidebar-foreground flex size-8 items-center justify-center rounded-none font-mono text-sm font-semibold',
      className,
    )}
  >
    {BRAND_NAME.charAt(0)}
  </span>
);
