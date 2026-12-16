import type { ReactNode } from 'react';

interface IProps {
  readonly ariaLabel: string;
  readonly children: ReactNode;
}

const ListRowGroup = ({ ariaLabel, children }: IProps) => (
  <ul aria-label={ariaLabel} className="divide-border border-border divide-y border-y">
    {children}
  </ul>
);

export { ListRowGroup };
