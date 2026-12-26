import {
  PAGE_PROPOSAL_DECISION,
  PAGE_PROPOSAL_LABEL_MAX_LENGTH,
  PAGE_PROPOSAL_STATUS,
  PAGE_PROPOSAL_TEXT_MAX_LENGTH,
  PAGE_TITLE_MAX_LENGTH,
} from '@neuma/shared';
import { z } from 'zod';
import { pagePropertyValueSchema } from '../../collections/schemas/pages.schema.schemas';
import { pageContentSchema, pageLocatorSchema } from '../../schemas/pages.schemas';

export const pageProposalSummarySchema = z.object({
  authorId: z.string(),
  authorName: z.string(),
  createdAt: z.string(),
  id: z.string(),
  isByAgent: z.boolean(),
  label: z.string(),
  revision: z.number(),
  sentAt: z.string().nullable(),
  status: z.enum(PAGE_PROPOSAL_STATUS),
});

export const pageProposalListSchema = z.array(pageProposalSummarySchema);

export const pageProposalSchema = pageProposalSummarySchema.extend({
  answers: z.array(
    z.object({
      comment: z.string(),
      createdAt: z.string(),
      decision: z.enum(PAGE_PROPOSAL_DECISION),
      isByAgent: z.boolean(),
      isCurrent: z.boolean(),
      name: z.string(),
      userId: z.string(),
    }),
  ),
  canApply: z.boolean(),
  canDecide: z.boolean(),
  canEdit: z.boolean(),
  changes: z.array(
    z.object({
      after: z.unknown(),
      before: z.unknown(),
      blockId: z.string(),
      kind: z.enum(['added', 'changed', 'moved', 'removed']),
    }),
  ),
  comments: z.array(
    z.object({
      authorId: z.string(),
      authorName: z.string(),
      blockId: z.string().nullable(),
      body: z.string(),
      createdAt: z.string(),
      id: z.string(),
      parentId: z.string().nullable(),
    }),
  ),
  conflicts: z.array(z.string()),
  draft: z.object({ content: pageContentSchema, title: z.string() }).nullable(),
  reason: z.string(),
  title: z.object({ after: z.string(), before: z.string() }).nullable(),
  trashes: z.boolean(),
  values: z.array(
    z.object({
      after: pagePropertyValueSchema.nullable(),
      before: pagePropertyValueSchema.nullable(),
      key: z.string(),
    }),
  ),
  waitingFor: z.array(z.object({ name: z.string(), userId: z.string() })),
});

export const pageProposalTargetSchema = pageLocatorSchema.extend({ proposalId: z.uuid() });

export const pageProposalDecisionSchema = pageProposalTargetSchema.extend({
  comment: z.string().max(PAGE_PROPOSAL_TEXT_MAX_LENGTH),
  decision: z.enum(PAGE_PROPOSAL_DECISION),
  revision: z.number().int(),
});

export const pageProposalRemarkSchema = pageProposalTargetSchema.extend({
  body: z.string().trim().min(1).max(PAGE_PROPOSAL_TEXT_MAX_LENGTH),
});

export const pageProposalSaveSchema = pageLocatorSchema.extend({
  content: pageContentSchema,
  label: z.string().max(PAGE_PROPOSAL_LABEL_MAX_LENGTH),
  /** Null starts the writer's draft; an id changes that proposal. */
  proposalId: z.uuid().nullable(),
  reason: z.string().max(PAGE_PROPOSAL_TEXT_MAX_LENGTH),
  shouldSend: z.boolean(),
  title: z.string().max(PAGE_TITLE_MAX_LENGTH),
  trashes: z.boolean(),
});

export const pageProposalApplySchema = pageProposalTargetSchema.extend({ revision: z.number().int() });
