import 'server-only';

import { unstable_rethrow } from 'next/navigation';
import { logger } from '@/lib/logger';
import { authenticatedRequest } from '@/shared/server/lib/authenticated-request.server';
import { PAGE_API_ROUTES } from '../../../constants/pages.constants';
import { pageProposalSchema } from '../../schemas/pages.proposals.schemas';
import type { PageProposalSave, PageProposalView } from '../../types/pages.proposals.types';

/** The draft is already saved, so a refusal to send it is answered with it instead of failing the whole save. */
export const sendSavedProposal = async (pageId: string, saved: PageProposalView): Promise<PageProposalSave> => {
  try {
    const route = `${PAGE_API_ROUTES.proposal(pageId, saved.id)}/send`;
    const sent = pageProposalSchema.parse(await authenticatedRequest(route, 'POST', {}));
    return { proposal: sent, sendFailed: false };
  } catch (error) {
    unstable_rethrow(error);
    logger.warn({ action: 'sendSavedProposal', error: error instanceof Error ? error.message : String(error) });
    return { proposal: saved, sendFailed: true };
  }
};
