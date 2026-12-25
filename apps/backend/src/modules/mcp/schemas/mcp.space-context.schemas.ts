import { AGENT_GUIDE_ATTACHMENT_MAX, AGENT_RULES_MAX_LENGTH } from '@neuma/shared';
import { z } from 'zod';
import { buildMcpAddressSchema, mcpRequestIdShape, mcpRuleRevisionsShape } from './mcp.common.schemas';

export const updateSpaceAgentContextInputSchema = z.object({
  guides: z
    .array(buildMcpAddressSchema('A page marked as a guide: a Neuma link to it, or its page id.'))
    .max(AGENT_GUIDE_ATTACHMENT_MAX)
    .optional()
    .describe('The guides of the whole space, replacing the ones it has; an empty list takes them off.'),
  rules: z
    .string()
    .max(AGENT_RULES_MAX_LENGTH)
    .nullable()
    .optional()
    .describe('The rules of the whole space, replacing the ones it has; null takes them off.'),
  space: z.uuid().describe('The space, by the id list_spaces gives.'),
  ...mcpRequestIdShape,
  ...mcpRuleRevisionsShape,
});

export const spaceAgentContextOutputSchema = z.object({
  guides: z.array(z.string()),
  rules: z.string().nullable(),
  space: z.string(),
});
