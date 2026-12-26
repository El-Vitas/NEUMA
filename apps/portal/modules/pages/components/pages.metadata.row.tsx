'use client';

import type { ReactNode } from 'react';

interface IProps {
  readonly children: ReactNode;
  readonly label: string;
  readonly labelId: string;
}

export const PagesMetadataRow = ({ children, label, labelId }: IProps) => (
  <div className="@container">
    <div className="flex flex-col gap-1 py-1 @xs:min-h-11 @xs:flex-row @xs:items-center @xs:gap-3 @xs:py-0">
      <span className="text-muted-foreground text-sm @xs:w-36 @xs:shrink-0 @xs:truncate" id={labelId}>
        {label}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  </div>
);
