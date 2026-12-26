import type { PageReviewOnScreen, PageReviewState } from '../types/pages.verification.types';

/** Nobody should answer for something they are not looking at. The title never follows the page by itself. */
export const isReviewedPageNotOnScreen = (
  { shownAt, shownTitle }: PageReviewOnScreen,
  { pageTitle, pageUpdatedAt }: Pick<PageReviewState, 'pageTitle' | 'pageUpdatedAt'>,
): boolean => pageTitle.trim() !== shownTitle.trim() || (shownAt !== null && pageUpdatedAt > shownAt);
