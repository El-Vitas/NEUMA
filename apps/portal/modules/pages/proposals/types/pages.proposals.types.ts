import type { PageNameLookup, PageProposalDecision } from '@neuma/shared';
import type { ReactNode } from 'react';
import type { z } from 'zod';
import type { AttachmentSummary } from '../../attachments/types/pages.attachments.types';
import type {
  PagePersonOption,
  PageRelatedRow,
  PageSchema,
  PageSchemaProperty,
} from '../../collections/types/pages.schema.types';
import type { PageContent, PageReference, PageSyncedSource } from '../../types/pages.types';
import type { pageProposalSchema, pageProposalSummarySchema } from '../schemas/pages.proposals.schemas';

export type PageProposalView = z.infer<typeof pageProposalSchema>;

export type PageProposalSummaryView = z.infer<typeof pageProposalSummarySchema>;

export interface PageProposalSave {
  readonly proposal: PageProposalView;
  readonly sendFailed: boolean;
}

export interface UsePageProposalsInput {
  readonly pageId: string;
  readonly spaceId: string;
}

/** What the page calls its properties and the ids their values hold. */
export interface ProposalVocabulary {
  readonly names: PageNameLookup;
  readonly properties: readonly PageSchemaProperty[];
}

export interface ProposalVocabularySource {
  readonly attachments: readonly Pick<AttachmentSummary, 'id' | 'originalFilename'>[];
  readonly people: readonly PagePersonOption[];
  readonly rows: readonly PageRelatedRow[];
  readonly schema: null | PageSchema;
}

/** What the page draws from besides its own text, which writing a proposal needs as much as the page does. */
export interface ProposalSurroundings {
  readonly embeddedCollections: Readonly<Record<string, ReactNode>>;
  readonly pages: readonly PageReference[];
  readonly personOptions: readonly PagePersonOption[];
  readonly syncedSources: readonly PageSyncedSource[];
}

export interface ProposalWriting {
  readonly content: PageContent;
  readonly label: string;
  readonly reason: string;
  readonly title: string;
  readonly trashes: boolean;
}

export interface ProposalHandlers {
  readonly apply: () => void;
  readonly decide: (decision: PageProposalDecision, comment: string) => void;
  readonly discard: () => void;
  readonly rebase: () => void;
  readonly remark: (body: string, onSaved: () => void) => void;
  readonly send: () => void;
}
