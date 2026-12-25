import { ACCESS_TOKEN_PERMISSIONS } from '@neuma/shared';
import type { McpProposalCall, McpProposeChangeInput, McpProposedEffects } from '../types/mcp.page-proposal.types';
import type { McpOpenedPage } from '../types/mcp.types';
import { requireMcpRowChangeAllowed } from './mcp.collections.lib';
import { requireMcpSuccess } from './mcp.page-access.lib';
import { requireMcpWholeTree } from './mcp.page-management.lib';
import { readMcpReviewViewer } from './mcp.page-review.lib';
import { requireMcpPermissionAt } from './mcp.tool.lib';

/** Applying writes what the proposal already holds; writing it adds what this call sends. */
const readProposedEffects = async (
  { call, dependencies, input, pageId }: McpProposalCall,
  action: NonNullable<McpProposeChangeInput['action']>,
): Promise<McpProposedEffects> => {
  if (action !== 'apply' || input.proposal === undefined)
    return {
      changesRow: action === 'write' && input.title !== undefined,
      trashes: action === 'write' && input.trash === true,
    };
  const proposal = requireMcpSuccess(
    await dependencies.proposals.read(pageId, input.proposal, readMcpReviewViewer(call)),
  );
  return { changesRow: proposal.title !== null || proposal.values.length > 0, trashes: proposal.trashes };
};

/** A proposal can do what the trash and rename tools do, so it takes the permissions they take. */
export const requireMcpProposedEffects = async (
  proposing: McpProposalCall,
  { page, place }: McpOpenedPage,
  action: NonNullable<McpProposeChangeInput['action']>,
): Promise<void> => {
  const { call, dependencies } = proposing;
  const { changesRow, trashes } = await readProposedEffects(proposing, action);
  if (changesRow) await requireMcpRowChangeAllowed(dependencies, call, { parentId: page.parentId, place });
  if (!trashes) return;
  requireMcpPermissionAt(call.principal, place, ACCESS_TOKEN_PERMISSIONS.pagesTrash);
  await requireMcpWholeTree(dependencies, call, page.id, ACCESS_TOKEN_PERMISSIONS.pagesTrash);
};
