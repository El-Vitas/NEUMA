import { NOTIFICATION_KIND, PAGE_REVIEW_EVENT_KIND, type PageReviewEventKind } from '@neuma/shared';
import type { PageApproverChange, PageReviewTrail, ReviewNotice } from './page.review.notice.domain.types';

export const listNotices = (
  recipientIds: readonly string[],
  notice: Omit<ReviewNotice, 'recipientId'>,
): readonly ReviewNotice[] => [...new Set(recipientIds)].map((recipientId) => ({ ...notice, recipientId }));

const isSameGroup = (first: readonly string[], second: readonly string[]): boolean =>
  first.length === second.length && first.every((id) => second.includes(id));

const resolveEventKind = ({ isSealRemoval, nextIds }: PageApproverChange): PageReviewEventKind => {
  if (isSealRemoval) return PAGE_REVIEW_EVENT_KIND.verificationRemoved;
  return nextIds.length === 0 ? PAGE_REVIEW_EVENT_KIND.approversRemoved : PAGE_REVIEW_EVENT_KIND.approversChanged;
};

/**
 * What a change of approvers leaves behind: a record, a request to the ones who arrive and a warning to the ones who
 * were already answering for the page. Nothing when the list stays as it was.
 */
export const planApproverChange = (change: PageApproverChange): PageReviewTrail => {
  const { actorId, nextIds, pageId, previousIds, requestedById, tokenId } = change;
  if (!change.isSealRemoval && isSameGroup(previousIds, nextIds)) return { event: null, notices: [] };
  const isNotActor = (userId: string): boolean => userId !== actorId;
  const arriving = nextIds.filter((id) => !previousIds.includes(id)).filter(isNotActor);
  const warned =
    previousIds.length === 0
      ? []
      : [...previousIds, ...(requestedById === null ? [] : [requestedById])]
          .filter(isNotActor)
          .filter((id) => !arriving.includes(id));
  return {
    event: { actorId, approverIds: nextIds, kind: resolveEventKind(change), pageId, tokenId },
    notices: [
      ...listNotices(arriving, { actorId, blockId: pageId, kind: NOTIFICATION_KIND.verificationAsked }),
      ...listNotices(warned, { actorId, blockId: pageId, kind: NOTIFICATION_KIND.approversChanged }),
    ],
  };
};
