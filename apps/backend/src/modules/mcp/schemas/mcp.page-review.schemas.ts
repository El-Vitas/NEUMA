import { PAGE_APPROVERS_MAX } from '@neuma/shared';
import { z } from 'zod';
import { buildMcpAddressSchema, mcpRequestIdShape, mcpRuleRevisionsShape } from './mcp.common.schemas';

export const reviewPageInputSchema = z.object({
  approvers: z
    .array(z.string().min(1))
    .max(PAGE_APPROVERS_MAX)
    .optional()
    .describe('Who must accept the page, by name or id, replacing the ones it has; an empty list takes them off.'),
  decision: z.enum(['accept', 'reject']).optional().describe('Answer as the owner of this token; needs revision.'),
  expiresOn: z.iso.date().optional().describe('With approvers: the day the verification stops being valid.'),
  page: buildMcpAddressSchema('The page: a Neuma link to it, or its page id.'),
  revision: z.string().min(1).optional().describe('With decision: the revision of the text you read and judged.'),
  ...mcpRequestIdShape,
  ...mcpRuleRevisionsShape,
});

export const pageReviewOutputSchema = z.object({
  approvers: z.array(z.object({ byAgent: z.boolean(), decision: z.string(), id: z.string(), name: z.string() })),
  isProtected: z.boolean(),
  page: z.string(),
  revision: z.string(),
  status: z.string(),
});
