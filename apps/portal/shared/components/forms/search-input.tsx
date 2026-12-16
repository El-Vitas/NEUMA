import { Search } from 'lucide-react';
import type { InputHTMLAttributes, Ref } from 'react';
import { cn } from '@/lib/utils';

interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  iconSize?: number;
  wrapperClassName?: string;
  ref?: Ref<HTMLInputElement>;
}

export const SearchInput = ({
  value,
  onChange,
  placeholder = 'Search...',
  iconSize = 3.5,
  className,
  wrapperClassName,
  ref,
  ...props
}: SearchInputProps) => {
  return (
    <div className={cn('relative', wrapperClassName)}>
      <Search
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
        style={{ width: iconSize, height: iconSize }}
      />
      <input
        className={cn(
          'border-border bg-background text-foreground h-9 w-full rounded-none border pr-3 pl-9 text-sm',
          'placeholder:text-muted-foreground',
          'focus:border-primary/50 focus:ring-primary/20 focus:ring-1 focus:outline-none',
          className,
        )}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        ref={ref}
        type="search"
        value={value}
        {...props}
      />
    </div>
  );
};

SearchInput.displayName = 'SearchInput';

export type { SearchInputProps };
