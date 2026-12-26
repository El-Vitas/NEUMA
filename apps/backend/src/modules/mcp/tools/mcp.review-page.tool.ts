import { ACCESS_TOKEN_PERMISSIONS, type PageReview } from '@neuma/shared';
import { MCP_TOOL_NAMES } from '../constants/mcp.constants';
import { MCP_REVIEW_MESSAGES } from '../constants/mcp.review.constants';
import { McpToolError } from '../infrastructure/errors/mcp.tool.error';
import { runMcpWrite } from '../lib/mcp.actions.lib';
import { requireMcpAgentRuleRevisions } from '../lib/mcp.agent-rules.lib';
import { canMcpAct, openMcpPage, readMcpPageId, requireMcpSuccess } from '../lib/mcp.page-access.lib';
import { findMcpPerson } from '../lib/mcp.page-management.lib';
import { describeMcpPageReview, readMcpReviewViewer } from '../lib/mcp.page-review.lib';
import { requireMcpPermissionAt } from '../lib/mcp.tool.lib';
import { pageReviewOutputSchema, reviewPageInputSchema } from '../schemas/mcp.page-review.schemas';
import type { McpReviewedPage, McpReviewPageInput, McpReviewPageOutput } from '../types/mcp.page-review.types';
import type { McpCall, McpServerDependencies, McpToolDefinition, McpWriteSession } from '../types/mcp.types';

const readReview = async (dependencies: McpServerDependencies, call: McpCall, pageId: string): Promise<PageReview> =>
  requireMcpSuccess(await dependencies.reviews.read(pageId, readMcpReviewViewer(call)));

/** Taking an approver off changes who has to agree, which only a token that may approve can do. */
const askApprovers = async (
  dependencies: McpServerDependencies,
  call: McpCall,
  { pageId, place }: McpReviewedPage,
  input: McpReviewPageInput,
): Promise<PageReview> => {
  requireMcpPermissionAt(call.principal, place, ACCESS_TOKEN_PERMISSIONS.pagesManage);
  const people = await dependencies.people.listAssignableMembers(call.workspace.id);
  const approverIds = (input.approvers ?? []).map((named) => findMcpPerson(people, named).id);
  const current = await readReview(dependencies, call, pageId);
  if (current.approvers.some((approver) => !approverIds.includes(approver.userId))) {
    requireMcpPermissionAt(call.principal, place, ACCESS_TOKEN_PERMISSIONS.pagesApprove);
  }
  const mayApprove = canMcpAct(call, place, ACCESS_TOKEN_PERMISSIONS.pagesApprove);
  const request = {
    acceptsForSelf: mayApprove,
    approverIds,
    expiresAt: input.expiresOn === undefined ? null : new Date(input.expiresOn),
    mayRemoveApprovers: mayApprove,
  };
  return requireMcpSuccess(await dependencies.reviews.setApprovers(pageId, request, readMcpReviewViewer(call)));
};

const answerReview = async (
  dependencies: McpServerDependencies,
  call: McpCall,
  { pageId, place }: McpReviewedPage,
  { decision, revision }: McpReviewPageInput,
): Promise<PageReview> => {
  requireMcpPermissionAt(call.principal, place, ACCESS_TOKEN_PERMISSIONS.pagesApprove);
  if (revision === undefined) throw new McpToolError(MCP_REVIEW_MESSAGES.revisionOfTextNeeded);
  const answer = { accepted: decision === 'accept', revision };
  return requireMcpSuccess(await dependencies.reviews.decide(pageId, answer, readMcpReviewViewer(call)));
};

const reviewPage = async (
  dependencies: McpServerDependencies,
  input: McpReviewPageInput,
  { call, record }: McpWriteSession,
): Promise<McpReviewPageOutput> => {
  const pageId = readMcpPageId(input.page);
  const { place } = await openMcpPage(dependencies, call, pageId, ACCESS_TOKEN_PERMISSIONS.pagesRead);
  const page = { pageId, place };
  const { approvers, decision } = input;
  if (approvers !== undefined && decision !== undefined) throw new McpToolError(MCP_REVIEW_MESSAGES.chooseOrDecide);
  if (approvers === undefined && decision === undefined) {
    return describeMcpPageReview(pageId, await readReview(dependencies, call, pageId));
  }
  await requireMcpAgentRuleRevisions(dependencies, call, [{ pageId }], input.ruleRevisions);
  const request = {
    blockIds: [],
    detail: { approvers: approvers !== undefined, decision: decision ?? null },
    pageId,
    tool: MCP_TOOL_NAMES.reviewPage,
  };
  const review = await record(request, () =>
    decision === undefined
      ? askApprovers(dependencies, call, page, input)
      : answerReview(dependencies, call, page, input),
  );
  return describeMcpPageReview(pageId, review);
};

const formatReviewText = ({ approvers, isProtected, revision, status }: McpReviewPageOutput): string =>
  [
    `Status: ${status}. Revision: ${revision}.`,
    isProtected ? 'Protected: it changes only through a proposal the approvers accept.' : '',
    ...approvers.map(
      ({ byAgent, decision, id, name }) => `- ${name} (${id}): ${decision}${byAgent ? ' by agent' : ''}`,
    ),
  ]
    .filter((line) => line !== '')
    .join('\n');

export const reviewPageTool: McpToolDefinition = {
  name: MCP_TOOL_NAMES.reviewPage,
  register: (server, dependencies) => {
    server.registerTool(
      MCP_TOOL_NAMES.reviewPage,
      {
        description:
          'Who must approve a page before it is verified. With only page, read the state and the revision of its text. With approvers, choose them. With decision and revision, accept or reject as the owner of this token, only after reading the text of that revision and only when they asked you to.',
        inputSchema: reviewPageInputSchema,
        outputSchema: pageReviewOutputSchema,
      },
      async (input) =>
        runMcpWrite(
          dependencies,
          { requestId: input.requestId, target: input.page, tool: MCP_TOOL_NAMES.reviewPage },
          (session) => reviewPage(dependencies, input, session),
          formatReviewText,
        ),
    );
  },
  requires: [ACCESS_TOKEN_PERMISSIONS.pagesManage, ACCESS_TOKEN_PERMISSIONS.pagesApprove],
};
