'use client';

import { useTranslations } from 'next-intl';
import { useTransition } from 'react';
import { toast } from 'sonner';
import { callAction, hasActionError, isActionSuccess } from '@/shared/lib/action-result';
import { browserLogger } from '../../lib/pages.browser-logger.lib';
import { duplicatePageAction, restorePageAction, trashPageAction } from '../../server/actions/pages.actions';
import type { PageSummary } from '../../types/pages.types';
import { PAGE_BULK_CONCURRENCY, PAGE_BULK_UNDO_DURATION } from '../constants/pages.row-context.constants';
import { mapWithConcurrency } from '../lib/pages.bulk-concurrency.lib';
import { updatePageRowPropertiesAction } from '../server/actions/pages.collections.actions';
import type { PagesBulkEditing } from '../types/pages.bulk-editing.types';
import type { PagePropertyValue, PagePropertyValues } from '../types/pages.schema.types';

/** One request per row, since the server answers per row, a few at a time. Each operation keeps what its undo needs. */
export const usePagesBulkEditing = (
  spaceId: string,
  valuesByRow: Readonly<Record<string, PagePropertyValues>>,
  onDone: () => void,
): PagesBulkEditing => {
  const t = useTranslations('pages.collection');
  const tErrors = useTranslations('errors');
  const [isWorking, startWorking] = useTransition();

  /** Runs one request per item with progress on screen; the answers come back in the order of the items. */
  const runWithProgress = async <Answer>(
    items: readonly string[],
    work: (item: string) => Promise<Answer>,
  ): Promise<readonly Answer[]> => {
    const toastId = toast.loading(t('bulkProgress', { done: 0, total: items.length }));
    try {
      return await mapWithConcurrency(items, PAGE_BULK_CONCURRENCY, work, (done) => {
        toast.loading(t('bulkProgress', { done, total: items.length }), { id: toastId });
      });
    } finally {
      toast.dismiss(toastId);
    }
  };

  /** True only when every row went; the rows that did not are named in the log and counted for the person. */
  const reportUndo = (rowIds: readonly string[], went: readonly boolean[]): void => {
    const failedIds = rowIds.filter((_rowId, position) => went[position] !== true);
    if (failedIds.length === 0) {
      toast.success(t('bulkUndone'));
      return;
    }
    browserLogger.warn({ failedIds }, 'Some rows of a bulk change could not be undone');
    toast.error(t('bulkUndoPartial', { count: failedIds.length, total: rowIds.length }));
  };

  const writeProperty = async (rowId: string, propertyKey: string, value: PagePropertyValue): Promise<boolean> => {
    const saved = await callAction(() =>
      updatePageRowPropertiesAction({
        pageId: rowId,
        propertyValues: { [propertyKey]: value },
        spaceId,
      }),
    );
    return !hasActionError(saved);
  };

  const trashRow = async (pageId: string): Promise<boolean> =>
    !hasActionError(await callAction(() => trashPageAction({ pageId, spaceId })));

  const restoreRow = async (pageId: string): Promise<boolean> =>
    !hasActionError(await callAction(() => restorePageAction({ pageId, spaceId })));

  /** The id of the copy, or null when the row could not be copied. */
  const duplicateRow = async (pageId: string): Promise<null | string> => {
    const copy = await callAction(() => duplicatePageAction({ pageId, spaceId, title: '' }));
    return isActionSuccess<PageSummary>(copy) ? copy.data.id : null;
  };

  const undoWith = (rowIds: readonly string[], work: (rowId: string) => Promise<boolean>): void => {
    startWorking(async () => {
      reportUndo(rowIds, await runWithProgress(rowIds, work));
    });
  };

  const undoProperty = (rowIds: readonly string[], propertyKey: string): void =>
    undoWith(rowIds, (rowId) => writeProperty(rowId, propertyKey, valuesByRow[rowId]?.[propertyKey] ?? null));

  const reportPartial = (asked: number, went: number): void => {
    if (went < asked) toast.error(t('bulkPartial', { count: asked - went, total: asked }));
  };

  const reportDone = (asked: number, done: number, message: string, undo: () => void): void => {
    if (done === 0) {
      toast.error(tErrors('generic'));
      return;
    }
    onDone();
    toast.success(message, { action: { label: t('bulkUndo'), onClick: undo }, duration: PAGE_BULK_UNDO_DURATION });
    reportPartial(asked, done);
  };

  const duplicateAll = async (rowIds: readonly string[]): Promise<void> => {
    const copies = await runWithProgress(rowIds, duplicateRow);
    const made = copies.filter((id) => id !== null);
    reportDone(rowIds.length, made.length, t('bulkDuplicated', { count: made.length }), () => undoWith(made, trashRow));
  };

  const setPropertyOnAll = async (
    rowIds: readonly string[],
    propertyKey: string,
    value: PagePropertyValue,
  ): Promise<void> => {
    const written = await runWithProgress(rowIds, (rowId) => writeProperty(rowId, propertyKey, value));
    const changedIds = rowIds.filter((_rowId, position) => written[position] === true);
    reportDone(rowIds.length, changedIds.length, t('bulkAssigned', { count: changedIds.length }), () =>
      undoProperty(changedIds, propertyKey),
    );
  };

  /** Counted and undone only for rows that really went; restoring one that never left would be a no-op. */
  const trashAll = async (rowIds: readonly string[]): Promise<void> => {
    const went = await runWithProgress(rowIds, trashRow);
    const trashed = rowIds.filter((_rowId, position) => went[position] === true);
    reportDone(rowIds.length, trashed.length, t('bulkTrashed', { count: trashed.length }), () =>
      undoWith(trashed, restoreRow),
    );
  };

  return {
    duplicateRows: (rowIds: readonly string[]) => startWorking(() => duplicateAll(rowIds)),
    isWorking,
    setPropertyOnRows: (rowIds: readonly string[], propertyKey: string, value: PagePropertyValue) =>
      startWorking(() => setPropertyOnAll(rowIds, propertyKey, value)),
    trashRows: (rowIds: readonly string[]) => startWorking(() => trashAll(rowIds)),
  };
};
