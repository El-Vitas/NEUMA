import { cn } from '@/lib/utils';
import { readChartTopValue } from '../lib/pages.chart.lib';
import { readPageOptionDotClass } from '../lib/pages.option-color.lib';
import type { PageChartPoint } from '../types/pages.chart.types';

interface IProps {
  readonly points: readonly PageChartPoint[];
}

/**
 * Drawn with boxes, not a canvas, so labels are selectable, zoomable and translatable.
 * Heights start from zero: a truncated baseline would exaggerate differences.
 */
export const PagesCollectionChartBars = ({ points }: IProps) => {
  const top = readChartTopValue(points.map((point) => point.value));

  return (
    <ul className="m-0 flex h-72 list-none items-stretch gap-4 p-0">
      {points.map((point) => (
        <li className="flex min-w-0 flex-1 flex-col items-center gap-2" key={point.key}>
          <div className="border-border flex w-full flex-1 flex-col justify-end gap-2 border-b">
            <span className="text-foreground text-center text-xs font-medium tabular-nums">{point.value}</span>
            <div
              className={cn('mx-auto w-full max-w-24 rounded-t-sm', readPageOptionDotClass(point.color))}
              style={{ height: `${(point.value / top) * 100}%` }}
            />
          </div>
          <span className="text-muted-foreground w-full truncate text-center text-xs" title={point.label}>
            {point.label}
          </span>
        </li>
      ))}
    </ul>
  );
};
