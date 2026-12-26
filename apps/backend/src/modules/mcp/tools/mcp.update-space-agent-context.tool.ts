import { ACCESS_TOKEN_PERMISSIONS } from '@neuma/shared';
import { MCP_NOTHING_TO_CHANGE_MESSAGE, MCP_TOOL_NAMES } from '../constants/mcp.constants';
import { McpToolError } from '../infrastructure/errors/mcp.tool.error';
import { runMcpWrite } from '../lib/mcp.actions.lib';
import { requireMcpAgentRuleRevisions } from '../lib/mcp.agent-rules.lib';
import { readMcpPageId, requireMcpSuccess } from '../lib/mcp.page-access.lib';
import { requireMcpPermissionAt } from '../lib/mcp.tool.lib';
import {
  spaceAgentContextOutputSchema,
  updateSpaceAgentContextInputSchema,
} from '../schemas/mcp.space-context.schemas';
import type { McpSpaceAgentContextOutput, McpUpdateSpaceAgentContextInput } from '../types/mcp.space-context.types';
import type { McpServerDependencies, McpToolDefinition, McpWriteSession } from '../types/mcp.types';

const updateSpaceAgentContext = async (
  dependencies: McpServerDependencies,
  input: McpUpdateSpaceAgentContextInput,
  { call, record }: McpWriteSession,
): Promise<McpSpaceAgentContextOutput> => {
  const { principal, workspace } = call;
  const spaceId = input.space;
  requireMcpPermissionAt(principal, { lineage: [], spaceId }, ACCESS_TOKEN_PERMISSIONS.pagesManage);
  if (input.rules === undefined && input.guides === undefined) throw new McpToolError(MCP_NOTHING_TO_CHANGE_MESSAGE);
  requireMcpSuccess(await dependencies.spaceContext.read(spaceId, workspace.id, principal.userId, principal.role));
  await requireMcpAgentRuleRevisions(dependencies, call, [{ spaceId }], input.ruleRevisions);
  // Only what was sent is written, so a change to the other half made meanwhile stays.
  const changes = {
    ...(input.rules === undefined ? {} : { agentRules: input.rules }),
    ...(input.guides === undefined ? {} : { guideIds: input.guides.map(readMcpPageId) }),
  };
  const request = {
    blockIds: [],
    detail: { guides: input.guides !== undefined, rules: input.rules !== undefined, spaceId },
    pageId: null,
    tool: MCP_TOOL_NAMES.updateSpaceAgentContext,
  };
  const saved = await record(request, async () =>
    requireMcpSuccess(
      await dependencies.spaceContext.save(spaceId, changes, workspace.id, principal.userId, principal.role),
    ),
  );
  return { guides: [...saved.guideIds], rules: saved.agentRules, space: spaceId };
};

const formatSpaceAgentContextText = ({ guides, rules, space }: McpSpaceAgentContextOutput): string =>
  `Space ${space} updated.\nRules: ${rules ?? 'none'}\nGuides: ${guides.length === 0 ? 'none' : guides.join(', ')}`;

export const updateSpaceAgentContextTool: McpToolDefinition = {
  name: MCP_TOOL_NAMES.updateSpaceAgentContext,
  register: (server, dependencies) => {
    server.registerTool(
      MCP_TOOL_NAMES.updateSpaceAgentContext,
      {
        description:
          'Change what every agent working in a space must follow: its rules and the guides that apply to all of it (administrators only, with a token allowed to manage pages there). Whatever you leave out stays as it is. Before changing them, send in ruleRevisions the current ones, as for any write.',
        inputSchema: updateSpaceAgentContextInputSchema,
        outputSchema: spaceAgentContextOutputSchema,
      },
      async (input) =>
        runMcpWrite(
          dependencies,
          { requestId: input.requestId, target: input.space, tool: MCP_TOOL_NAMES.updateSpaceAgentContext },
          (session) => updateSpaceAgentContext(dependencies, input, session),
          formatSpaceAgentContextText,
        ),
    );
  },
  requires: [ACCESS_TOKEN_PERMISSIONS.pagesManage],
};
