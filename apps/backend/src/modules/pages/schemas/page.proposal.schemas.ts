import { PAGE_PROPOSAL_STATUS, pageContentSchema, readStoredPageContent } from '@neuma/shared';
import { z } from 'zod';
import { pageStoredJsonSchema } from './page.block.schemas';

/** A proposal keeps documents as they were written, so they are read through the content migrations. */
const storedContentSchema = z.unknown().transform((value) => pageContentSchema.parse(readStoredPageContent(value)));

export const proposalValuesSchema = z.record(z.string(), z.json());

export const proposalTextSchema = {
  json: pageStoredJsonSchema,
  row: z.object({
    authorId: z.string(),
    authorTokenId: z.string().nullable(),
    baseContent: storedContentSchema,
    baseTitle: z.string(),
    baseValues: proposalValuesSchema,
    content: storedContentSchema,
    createdAt: z.date(),
    id: z.string(),
    label: z.string(),
    pageId: z.string(),
    reason: z.string(),
    revision: z.number(),
    sentAt: z.date().nullable(),
    status: z.enum(PAGE_PROPOSAL_STATUS),
    title: z.string(),
    trashes: z.boolean(),
    values: proposalValuesSchema,
  }),
};
