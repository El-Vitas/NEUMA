import type { RowData, Table } from '@tanstack/react-table';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { DataTableFeatures } from '@/shared/types/table.types';

interface DataTablePaginationProps<TData extends RowData> extends React.ComponentProps<'div'> {
  readonly table: Table<DataTableFeatures, TData>;
  readonly pageSizeOptions?: number[];
  readonly totalCount?: number;
}

export const DataTablePagination = <TData extends RowData>({
  table,
  pageSizeOptions = [10, 20, 30, 40, 50],
  totalCount,
  className,
  ...props
}: Readonly<DataTablePaginationProps<TData>>) => {
  const t = useTranslations('common');
  const { pageIndex, pageSize } = table.store.state.pagination;
  const rangeStart = pageIndex * pageSize + 1;
  const rangeEnd =
    totalCount === undefined ? rangeStart + pageSize - 1 : Math.min(rangeStart + pageSize - 1, totalCount);

  return (
    <div
      className={cn('flex flex-col gap-3 px-1 py-2 sm:flex-row sm:items-center sm:justify-between', className)}
      {...props}
    >
      <div className="text-muted-foreground flex items-center gap-3 text-sm whitespace-nowrap">
        {totalCount !== undefined && totalCount > 0 && (
          <span>{t('resultsRange', { start: rangeStart, end: rangeEnd, total: totalCount })}</span>
        )}
        {totalCount === 0 && <span>{t('zeroResults')}</span>}
        {table.getFilteredSelectedRowModel().rows.length > 0 && (
          <span>
            {t('selectedRows', {
              selected: table.getFilteredSelectedRowModel().rows.length,
              total: table.getFilteredRowModel().rows.length,
            })}
          </span>
        )}
      </div>
      <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex items-center gap-2">
          <Select
            onValueChange={(value) => {
              table.setPageSize(Number(value));
            }}
            value={`${table.store.state.pagination.pageSize}`}
          >
            <SelectTrigger className="text-foreground h-8 rounded-none border">
              <SelectValue placeholder={table.store.state.pagination.pageSize} />
            </SelectTrigger>
            <SelectContent side="top">
              {pageSizeOptions.map((pageSize) => (
                <SelectItem key={pageSize} value={`${pageSize}`}>
                  {pageSize}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="text-foreground flex items-center text-sm font-medium">
          {table.getPageCount() === 0 ? 0 : table.store.state.pagination.pageIndex + 1} / {table.getPageCount()}
        </div>
        <div className="flex items-center gap-1">
          <Button
            aria-label={t('firstPage')}
            className="text-foreground hidden size-8 rounded-none lg:flex"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.setPageIndex(0)}
            size="icon"
            variant="outline"
          >
            <ChevronsLeft />
          </Button>
          <Button
            aria-label={t('previousPage')}
            className="text-foreground size-8 rounded-none"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
            size="icon"
            variant="outline"
          >
            <ChevronLeft />
          </Button>
          <Button
            aria-label={t('nextPage')}
            className="text-foreground size-8 rounded-none"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
            size="icon"
            variant="outline"
          >
            <ChevronRight />
          </Button>
          <Button
            aria-label={t('lastPage')}
            className="text-foreground hidden size-8 rounded-none lg:flex"
            disabled={!table.getCanNextPage()}
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            size="icon"
            variant="outline"
          >
            <ChevronsRight />
          </Button>
        </div>
      </div>
    </div>
  );
};
