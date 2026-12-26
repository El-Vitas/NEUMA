interface IProps {
  readonly label: string;
  readonly value: React.ReactNode;
}

/** Renders a dt/dd pair; place it inside a dl. */
export const DetailRow = ({ label, value }: IProps) => (
  <div className="grid grid-cols-1 gap-1 py-4 last:pb-0 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-6">
    <dt className="text-muted-foreground text-sm">{label}</dt>
    <dd className="text-foreground text-sm font-medium wrap-anywhere">{value}</dd>
  </div>
);
