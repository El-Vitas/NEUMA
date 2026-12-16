import type * as React from 'react';

interface IProps {
  readonly action?: React.ReactNode;
  readonly id?: string;
  readonly subtitle?: string;
  readonly title: string;
}

export const SectionHeader = ({ action, id, subtitle, title }: IProps) => (
  <div className="flex flex-col items-start justify-between gap-4 sm:flex-row">
    <div className="max-w-prose min-w-0">
      <h2 className="text-foreground text-xl font-semibold" id={id}>
        {title}
      </h2>
      {subtitle && <p className="text-muted-foreground mt-1 text-sm">{subtitle}</p>}
    </div>
    {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
  </div>
);
