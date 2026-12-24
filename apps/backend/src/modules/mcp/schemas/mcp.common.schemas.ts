import { z } from 'zod';
import { MCP_OFFSET_CURSOR_PATTERN } from '../constants/mcp.constants';
import {
  MCP_ADDRESS_MAX_LENGTH,
  MCP_FETCH_RULE_REVISION_MAX_LENGTH,
  MCP_ID_MAX_LENGTH,
  MCP_REQUEST_ID_MAX_LENGTH,
  MCP_RULE_REVISIONS_LIMIT,
} from '../constants/mcp.limits.constants';

export const mcpIdSchema = z.string().max(MCP_ID_MAX_LENGTH);

export const buildMcpAddressSchema = (description: string): z.ZodString =>
  z.string().trim().min(1).max(MCP_ADDRESS_MAX_LENGTH).describe(description);

/** Retrying a creating request with the same id does not create twice. */
export const mcpRequestIdShape = {
  requestId: z
    .string()
    .trim()
    .min(1)
    .max(MCP_REQUEST_ID_MAX_LENGTH)
    .optional()
    .describe(
      'Any id you choose for this call, such as a UUID. If you retry because no answer came back, send the same one: it is not done twice.',
    ),
};

export const mcpAgentRuleRevisionSchema = z.object({
  id: z.string().trim().min(1).max(MCP_ID_MAX_LENGTH),
  revision: z.string().min(1).max(MCP_FETCH_RULE_REVISION_MAX_LENGTH),
});

/** Write tools ask for the rules of the page they change, so the agent reads them before writing. */
export const mcpRuleRevisionsShape = {
  ruleRevisions: z
    .array(mcpAgentRuleRevisionSchema)
    .max(MCP_RULE_REVISIONS_LIMIT)
    .optional()
    .describe(
      'The agent rules and guides that apply where this writes, each by the id and revision fetch gave you (for a guide, the revision comes when you fetch the guide itself). Required before writing: if one is missing or out of date, nothing is changed; rules come back in full and guides as links to open, so you can read them and retry.',
    ),
};

/** Opaque: passed back exactly as the previous chunk returned it. */
export const buildMcpOffsetCursorSchema = (description: string): z.ZodOptional<z.ZodString> =>
  z.string().regex(MCP_OFFSET_CURSOR_PATTERN).optional().describe(description);
