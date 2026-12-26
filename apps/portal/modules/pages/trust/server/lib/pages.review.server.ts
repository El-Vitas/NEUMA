import 'server-only';

import type { PageReviewEvent } from '@neuma/shared';
import { ApiError } from '@/shared/lib/api';
import { apiRequest } from '@/shared/lib/api-server';
import { PAGE_API_ROUTES } from '../../../constants/pages.constants';
import { pageReviewHistorySchema } from '../../schemas/pages.review.schemas';

const isDenied = (error: unknown): boolean =>
  error instanceof ApiError && (error.status === 403 || error.status === 404);

/** The server decides who sees the record, so a refusal is an empty one. */
export const readReviewHistory = async (pageId: string, accessToken: string): Promise<readonly PageReviewEvent[]> => {
  try {
    const answered = await apiRequest<unknown>(PAGE_API_ROUTES.reviewHistory(pageId), accessToken);
    return pageReviewHistorySchema.parse(answered).events;
  } catch (error) {
    if (isDenied(error)) return [];
    throw error;
  }
};
