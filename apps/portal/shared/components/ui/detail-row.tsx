interface IProps {
  readonly label: string;
  readonly value: React.ReactNode;
}

export const DetailRow = ({ label, value }: IProps) => (
  <div>
    <p className="text-muted-foreground mb-1 text-xs">{label}</p>
    <p className="text-foreground">{value}</p>
  </div>
);
