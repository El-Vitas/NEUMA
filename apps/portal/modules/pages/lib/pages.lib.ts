import { extractPageContentSegments, joinPageContentSegmentsForDisplay } from '@neuma/shared';
import { BRAND_NAME } from '@/shared/constants/brand.constants';
import type { PageContent, PageLifecycle, PageSummary } from '../types/pages.types';

/** The backend decides by the viewer's role on the page itself; the trash only closes it further. */
export const canEditPage = (page: Pick<PageSummary, 'canEdit' | 'lifecycle'>): boolean =>
  page.canEdit && page.lifecycle !== 'TRASHED';

/** Commenting changes no words, so a protected page still takes comments from whoever may edit it. */
export const canCommentOnPage = (page: Pick<PageSummary, 'lifecycle'>, canEdit: boolean, isLocked: boolean): boolean =>
  canEdit && !isLocked && page.lifecycle === 'ACTIVE';

/** A protected page only changes through proposals, its guides included. */
export const canManagePageGuides = (canManageAgentRules: boolean | undefined, isProtected: boolean): boolean =>
  Boolean(canManageAgentRules) && !isProtected;

/** Who cannot write gets no live changes, so the text on screen is the one that was loaded. */
export const readShownAt = (canWrite: boolean, updatedAt: Date): Date | null => (canWrite ? null : updatedAt);

/** Page name first: a row of tabs is read by its first word. */
export const buildPageDocumentTitle = (title: string, untitledLabel: string): string => {
  const writtenTitle = title.trim();
  return `${writtenTitle.length > 0 ? writtenTitle : untitledLabel} · ${BRAND_NAME}`;
};

/** Trash and lock have different ways out, so each gets its own message instead of a generic "read only". */
export const resolveReadOnlyMessage = (
  lifecycle: PageLifecycle,
  isLocked: boolean,
  say: (key: string) => string,
  isBlockSyncUnavailable = false,
  isProtected = false,
): string => {
  if (isBlockSyncUnavailable) return say('blockSyncUnavailable');
  if (lifecycle === 'TRASHED') return say('trashReadOnly');
  if (isLocked) return say('lock.banner');
  return isProtected ? say('reviewBanner') : say('readOnly');
};

export const extractPageText = (content: PageContent): string =>
  joinPageContentSegmentsForDisplay(extractPageContentSegments(content));
