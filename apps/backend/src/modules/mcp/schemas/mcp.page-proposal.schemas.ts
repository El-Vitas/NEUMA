import {
  PAGE_PROPOSAL_DECISION,
  PAGE_PROPOSAL_LABEL_MAX_LENGTH,
  PAGE_PROPOSAL_TEXT_MAX_LENGTH,
  PAGE_TITLE_MAX_LENGTH,
} from '@neuma/shared';
import { z } from 'zod';
import { buildMcpAddressSchema, mcpRequestIdShape, mcpRuleRevisionsShape } from './mcp.common.schemas';
import { insertBlocksInputSchema, updateBlockInputSchema } from './mcp.pages.schemas';

const { after, at, before, blocks, inside } = insertBlocksInputSchema.shape;

export const proposeChangeInputSchema = z.object({
  action: z.enum(['write', 'send', 'discard', 'answer', 'comment', 'rebase', 'apply']).optional(),
  block: z.string().min(1).optional().describe('With comment: the block the comment is about.'),
  comment: z
    .string()
    .max(PAGE_PROPOSAL_TEXT_MAX_LENGTH)
    .optional()
    .describe('With comment, or with answer (required unless approving).'),
  decision: z.enum(PAGE_PROPOSAL_DECISION).optional().describe('With answer.'),
  insert: z
    .object({ after, at, before, blocks, inside })
    .optional()
    .describe('With write: new blocks, placed like insert_blocks.'),
  label: z.string().max(PAGE_PROPOSAL_LABEL_MAX_LENGTH).optional().describe('With write: a short name.'),
  page: buildMcpAddressSchema('The page: a Neuma link to it, or its page id.'),
  proposal: z.string().min(1).optional().describe('The proposal; omit to write your draft of the page.'),
  reason: z.string().max(PAGE_PROPOSAL_TEXT_MAX_LENGTH).optional().describe('With write: why the change.'),
  remove: z.array(z.string().min(1)).optional().describe('With write: blocks to take out.'),
  replace: z
    .object({ block: updateBlockInputSchema.shape.block, with: updateBlockInputSchema.shape.replacement.unwrap() })
    .optional()
    .describe('With write: one block rewritten; it keeps its id.'),
  replyTo: z.string().min(1).optional().describe('With comment: the comment being answered.'),
  revision: z.number().int().min(1).optional().describe('With answer or apply: the revision you read.'),
  title: z.string().max(PAGE_TITLE_MAX_LENGTH).optional().describe('With write: a new title for the page.'),
  trash: z.boolean().optional().describe('With write: the proposal sends the page to the trash.'),
  ...mcpRequestIdShape,
  ...mcpRuleRevisionsShape,
});

const proposalOverviewShape = {
  author: z.string(),
  byAgent: z.boolean(),
  id: z.string(),
  label: z.string(),
  revision: z.number(),
  status: z.string(),
};

export const proposeChangeOutputSchema = z.object({
  page: z.string(),
  proposal: z
    .object({
      ...proposalOverviewShape,
      answers: z.array(z.object({ comment: z.string(), current: z.boolean(), decision: z.string(), name: z.string() })),
      canApply: z.boolean(),
      changes: z.array(z.object({ after: z.string(), before: z.string(), block: z.string(), kind: z.string() })),
      comments: z.array(
        z.object({
          author: z.string(),
          block: z.string().nullable(),
          body: z.string(),
          id: z.string(),
          replyTo: z.string().nullable(),
        }),
      ),
      conflicts: z.array(z.string()),
      reason: z.string(),
      title: z.string().nullable(),
      trash: z.boolean(),
      waitingFor: z.array(z.string()),
    })
    .optional(),
  proposals: z.array(z.object(proposalOverviewShape)).optional(),
});
