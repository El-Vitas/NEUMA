import type { InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import { Input } from '@/shared/components/ui/input';

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  inputClassName?: string;
}

const FormField = ({ id, label, inputClassName, ...inputProps }: FormFieldProps) => {
  return (
    <div>
      <label className="text-status-muted mb-2 block text-sm" htmlFor={id}>
        {label}
      </label>
      <Input
        className={cn('border-border bg-surface-container-low h-12 border', inputClassName)}
        id={id}
        {...inputProps}
      />
    </div>
  );
};

export { FormField };
