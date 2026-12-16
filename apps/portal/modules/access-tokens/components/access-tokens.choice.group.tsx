'use client';

import { cn } from '@/lib/utils';
import { hasChoiceHint } from '../lib/access-tokens.lib';
import type { AccessTokenChoice } from '../types/access-tokens.types';

interface IProps<TValue extends string> {
  readonly legend: string;
  readonly name: string;
  readonly onChange: (value: TValue) => void;
  readonly options: readonly AccessTokenChoice<TValue>[];
  readonly value: TValue;
}

/** Native radios in a fieldset, so arrow keys move through the group and screen readers announce the question. */
export const AccessTokensChoiceGroup = <TValue extends string>({
  legend,
  name,
  onChange,
  options,
  value,
}: IProps<TValue>) => (
  <fieldset className="min-w-0 space-y-2 border-0 p-0">
    <legend className="text-foreground mb-2 text-sm font-medium">{legend}</legend>
    <div className={options.some(hasChoiceHint) ? 'grid gap-2 sm:grid-cols-2' : 'flex flex-wrap gap-2'}>
      {options.map((option) => (
        <label
          className={cn(
            'border-border bg-surface has-checked:border-primary has-focus-visible:ring-ring flex min-h-11 gap-3 border px-3 py-2 has-focus-visible:ring-2',
            hasChoiceHint(option) ? 'items-start' : 'items-center',
            option.isDisabled === true ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
          )}
          key={option.value}
        >
          <input
            checked={option.value === value}
            className="accent-primary mt-0.5 size-4 shrink-0"
            disabled={option.isDisabled}
            name={name}
            onChange={() => onChange(option.value)}
            type="radio"
            value={option.value}
          />
          <span className="min-w-0">
            <span className="text-foreground block text-sm">{option.label}</span>
            {hasChoiceHint(option) && <span className="text-muted-foreground block text-xs">{option.hint}</span>}
          </span>
        </label>
      ))}
    </div>
  </fieldset>
);
