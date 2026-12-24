import { createHash } from 'node:crypto';
import { BLOCK_TYPE } from '@neuma/shared';
import { PAGE_REVISION_LENGTH } from '../constants/page.review.constants';
import type { PageRevisionBlock } from '../domain/page.review.domain.types';

/** Object keys come back from the database in any order, so they are sorted before hashing. */
const toStableJson = (value: unknown): string =>
  JSON.stringify(value, (_key, inner: unknown) =>
    inner !== null && typeof inner === 'object' && !Array.isArray(inner)
      ? Object.fromEntries(Object.entries(inner).sort(([first], [second]) => first.localeCompare(second)))
      : inner,
  );

/** Names what the page says. The icon, cover and font live in the page's own format and are left out. */
export const computePageRevision = (pageId: string, blocks: readonly PageRevisionBlock[]): string => {
  const said = [...blocks]
    .sort((first, second) => first.id.localeCompare(second.id))
    .map(({ children, format, id, properties, type }) => [
      id,
      type,
      properties,
      children,
      id === pageId && type === BLOCK_TYPE.page ? null : format,
    ]);
  return createHash('sha256').update(toStableJson(said)).digest('hex').slice(0, PAGE_REVISION_LENGTH);
};
