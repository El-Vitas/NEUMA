import { ACCESS_TOKEN_PERMISSIONS, listAccessTokenGrantedPermissions, type ReviewPendingItem } from '@neuma/shared';
import { MCP_TOOL_NAMES } from '../constants/mcp.constants';
import { MCP_REVIEW_MESSAGES } from '../constants/mcp.review.constants';
import { McpToolError } from '../infrastructure/errors/mcp.tool.error';
import { runMcpWrite } from '../lib/mcp.actions.lib';
import { buildMcpPageUrl } from '../lib/mcp.address.lib';
import { canMcpAct, openMcpPage, readMcpPageId, requireMcpSuccess } from '../lib/mcp.page-access.lib';
import { readMcpReviewViewer } from '../lib/mcp.page-review.lib';
import { listReviewsInputSchema, listReviewsOutputSchema } from '../schemas/mcp.reviews.schemas';
import type { McpListReviewsInput, McpListReviewsOutput } from '../types/mcp.reviews.types';
import type { McpCall, McpServerDependencies, McpToolDefinition, McpWriteSession } from '../types/mcp.types';

/** The notices are a preference of the person, which a token that only reads has no business changing. */
const saveNotices = async (
  dependencies: McpServerDependencies,
  isEnabled: boolean,
  { call, record }: McpWriteSession,
): Promise<void> => {
  const granted = listAccessTokenGrantedPermissions(call.principal.access);
  const { pagesApprove, pagesWrite } = ACCESS_TOKEN_PERMISSIONS;
  if (!granted.includes(pagesWrite) && !granted.includes(pagesApprove)) {
    throw new McpToolError(MCP_REVIEW_MESSAGES.noticesNeedAWriter);
  }
  const request = { blockIds: [], detail: { notices: isEnabled }, pageId: null, tool: MCP_TOOL_NAMES.listReviews };
  await record(request, () => dependencies.reviewInbox.setNoticesEnabled(readMcpReviewViewer(call), isEnabled));
};

/** Only what this token may read, whatever the person who owns it can. */
const keepReadable = async (
  dependencies: McpServerDependencies,
  call: McpCall,
  items: readonly ReviewPendingItem[],
): Promise<McpListReviewsOutput['pending']> => {
  const places = await dependencies.placeReader.readPlaces(
    items.map((item) => item.pageId),
    call.workspace.id,
  );
  return items
    .filter(({ pageId }) => {
      const place = places.get(pageId);
      return place !== undefined && canMcpAct(call, place, ACCESS_TOKEN_PERMISSIONS.pagesRead);
    })
    .map((item) => ({
      kind: item.kind,
      label: item.label,
      overdue: item.isOverdue,
      page: item.pageId,
      proposal: item.proposalId,
      since: item.since,
      title: item.pageTitle,
      url: buildMcpPageUrl(dependencies.portalUrl, item.spaceId, item.pageId, null),
    }));
};

const readHistory = async (
  dependencies: McpServerDependencies,
  call: McpCall,
  address: string,
): Promise<NonNullable<McpListReviewsOutput['history']>> => {
  const pageId = readMcpPageId(address);
  await openMcpPage(dependencies, call, pageId, ACCESS_TOKEN_PERMISSIONS.pagesRead);
  const events = requireMcpSuccess(await dependencies.reviewInbox.readHistory(pageId, readMcpReviewViewer(call)));
  return events.map((event) => ({
    actor: event.actorName,
    approvers: [...event.approverNames],
    at: event.createdAt,
    byAgent: event.isByAgent,
    kind: event.kind,
  }));
};

const listReviews = async (
  dependencies: McpServerDependencies,
  input: McpListReviewsInput,
  session: McpWriteSession,
): Promise<McpListReviewsOutput> => {
  const { call } = session;
  if (input.notices !== undefined) await saveNotices(dependencies, input.notices, session);
  const viewer = readMcpReviewViewer(call);
  const pending = await keepReadable(dependencies, call, await dependencies.reviewInbox.listPending(viewer));
  const notices = await dependencies.reviewInbox.readNoticesEnabled(viewer);
  if (input.page === undefined) return { notices, pending };
  return { history: await readHistory(dependencies, call, input.page), notices, pending };
};

const formatPendingLine = (item: McpListReviewsOutput['pending'][number]): string => {
  const proposal = item.proposal === null ? '' : `, proposal ${item.proposal} "${item.label}"`;
  const overdue = item.overdue ? ', overdue' : '';
  return `- ${item.kind}: ${item.title} (page ${item.page}${proposal})${overdue}`;
};

const formatReviewsText = ({ history, notices, pending }: McpListReviewsOutput): string =>
  [
    pending.length === 0 ? 'Nothing is waiting for you.' : 'Waiting for you:',
    ...pending.map(formatPendingLine),
    ...(history ?? []).map(
      ({ actor, approvers, at, byAgent, kind }) =>
        `${at.slice(0, 10)} ${kind} by ${actor}${byAgent ? ' (through an agent)' : ''}: ${approvers.join(', ')}`,
    ),
    notices ? '' : 'Review notices are off.',
  ]
    .filter((line) => line !== '')
    .join('\n');

export const listReviewsTool: McpToolDefinition = {
  name: MCP_TOOL_NAMES.listReviews,
  register: (server, dependencies) => {
    server.registerTool(
      MCP_TOOL_NAMES.listReviews,
      {
        description:
          'What is waiting for the owner of this token: pages to approve, proposals to answer and own proposals sent back, the oldest first. With page, also who changed its approvers. With notices, turn the review notices on or off.',
        inputSchema: listReviewsInputSchema,
        outputSchema: listReviewsOutputSchema,
      },
      async (input) =>
        runMcpWrite(
          dependencies,
          { requestId: input.requestId, target: input.page ?? '', tool: MCP_TOOL_NAMES.listReviews },
          (session) => listReviews(dependencies, input, session),
          formatReviewsText,
        ),
    );
  },
  requires: [ACCESS_TOKEN_PERMISSIONS.pagesRead],
};
