import { z } from 'zod';
import { buildMcpAddressSchema, mcpRequestIdShape } from './mcp.common.schemas';

export const listReviewsInputSchema = z.object({
  notices: z.boolean().optional().describe('Turn the review notices of the owner of this token on or off.'),
  page: buildMcpAddressSchema(
    'Also give who changed the approvers of this page: a Neuma link or its page id.',
  ).optional(),
  ...mcpRequestIdShape,
});

export const listReviewsOutputSchema = z.object({
  history: z
    .array(
      z.object({
        actor: z.string(),
        approvers: z.array(z.string()),
        at: z.string(),
        byAgent: z.boolean(),
        kind: z.string(),
      }),
    )
    .optional(),
  notices: z.boolean(),
  pending: z.array(
    z.object({
      kind: z.string(),
      label: z.string(),
      overdue: z.boolean(),
      page: z.string(),
      proposal: z.string().nullable(),
      since: z.string(),
      title: z.string(),
      url: z.string(),
    }),
  ),
});
