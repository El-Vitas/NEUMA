import { cn } from '@/lib/utils';
import { BRAND_NAME } from '@/shared/constants/brand.constants';

interface LogoProps {
  className?: string;
}

export const BrandWordmark = ({ className }: LogoProps) => (
  <span className={cn('text-sidebar-foreground font-mono text-xl font-semibold tracking-tight', className)}>
    {BRAND_NAME}
  </span>
);
