import type { WorkspaceContextService } from '../../../common/infrastructure/persistence/workspace-context.service';
import type { TokenPayload } from '../../../common/types/auth.types';
import type { PageReviewViewer } from '../domain/page.review.domain.types';

export const resolvePageReviewViewer = async (
  workspaces: WorkspaceContextService,
  payload: TokenPayload,
): Promise<PageReviewViewer> => {
  const workspace = await workspaces.resolveForUser(payload.sub, payload.role);
  return { role: payload.role, userId: payload.sub, workspaceId: workspace.id };
};
