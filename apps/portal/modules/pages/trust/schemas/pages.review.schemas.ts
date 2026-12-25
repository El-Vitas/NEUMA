import { PAGE_APPROVERS_MAX, PAGE_REVIEW_DECISION, PAGE_REVIEW_EVENT_KIND, PAGE_REVIEW_STATUS } from '@neuma/shared';
import { z } from 'zod';
import { pageLocatorSchema } from '../../schemas/pages.schemas';

export const pageReviewSchema = z.object({
  approvers: z.array(
    z.object({
      decidedAt: z.coerce.date().nullable(),
      decision: z.enum(PAGE_REVIEW_DECISION),
      isByAgent: z.boolean(),
      name: z.string(),
      userId: z.string(),
    }),
  ),
  canDecide: z.boolean(),
  canManage: z.boolean(),
  expiresAt: z.coerce.date().nullable(),
  isProtected: z.boolean(),
  requestedById: z.string().nullable(),
  revision: z.string(),
  status: z.enum(PAGE_REVIEW_STATUS),
});

export const pageReviewHistorySchema = z.object({
  events: z.array(
    z.object({
      actorName: z.string(),
      approverNames: z.array(z.string()),
      createdAt: z.string(),
      id: z.string(),
      isByAgent: z.boolean(),
      kind: z.enum(PAGE_REVIEW_EVENT_KIND),
    }),
  ),
});

export const pageReviewReadSchema = pageLocatorSchema;

export const pageApproversSchema = pageLocatorSchema.extend({
  approverIds: z.array(z.uuid()).max(PAGE_APPROVERS_MAX),
});

export const pageApprovalSchema = pageLocatorSchema.extend({
  accepted: z.boolean(),
  revision: z.string().min(1),
});
