import { Injectable } from '@nestjs/common';
import { isUniqueViolation, or } from '@neuma/db';
import { PAGE_PROPOSAL_STATUS, type PageProposalRemark } from '@neuma/shared';
import { PrismaService } from '../../../../prisma/prisma.service';
import {
  PAGE_PROPOSAL_ANSWERABLE_STATUSES,
  PAGE_PROPOSAL_EDITABLE_STATUSES,
  PAGE_PROPOSAL_LIST_MAX,
} from '../../constants/page.review.constants';
import type { StoredProposalAnswer } from '../../domain/page.proposal.domain.types';
import type { ReviewNotice } from '../../domain/page.review.notice.domain.types';
import { proposalTextSchema } from '../../schemas/page.proposal.schemas';
import type {
  ProposalAnswerInput,
  ProposalAnswerOutcome,
  ProposalEdit,
  ProposalRemarkInput,
  ProposalTransition,
  StoredProposal,
  StoredProposalSummary,
} from '../../types/page.proposal.types';
import { PageReviewNoticeWriter } from './page.review.notice.writer';

const toColumns = ({ label, proposed, reason, trashes }: ProposalEdit) => ({
  content: proposalTextSchema.json.parse(proposed.content),
  label,
  reason,
  title: proposed.title,
  trashes,
  updatedAt: new Date(),
  values: proposalTextSchema.json.parse(proposed.values),
});

@Injectable()
export class PageProposalRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notices: PageReviewNoticeWriter,
  ) {}

  async find(proposalId: string, pageId: string): Promise<null | StoredProposal> {
    const row = await this.prisma.models.PageProposal.where({ id: proposalId, pageId })
      .include('author', (author) => author.select('name'))
      .first();
    return row === null ? null : this.toProposal(row);
  }

  /** Without the documents. Somebody else's is listed only for who may see it, and never while it is a draft. */
  async list(pageId: string, viewerId: string, seesOthers: boolean): Promise<readonly StoredProposalSummary[]> {
    const rows = await this.prisma.models.PageProposal.select(
      'id',
      'authorId',
      'authorTokenId',
      'label',
      'status',
      'revision',
      'sentAt',
      'createdAt',
    )
      .where({ pageId })
      .where((proposal) =>
        seesOthers
          ? or(proposal.authorId.eq(viewerId), proposal.status.neq(PAGE_PROPOSAL_STATUS.draft))
          : proposal.authorId.eq(viewerId),
      )
      .include('author', (author) => author.select('name'))
      .orderBy((proposal) => proposal.createdAt.desc())
      .limit(PAGE_PROPOSAL_LIST_MAX)
      .all();
    return rows.map(({ author, ...row }) => ({ ...row, authorName: author?.name ?? '' }));
  }

  async findDraftId(pageId: string, authorId: string): Promise<null | string> {
    const row = await this.prisma.models.PageProposal.select('id')
      .where({ authorId, pageId, status: PAGE_PROPOSAL_STATUS.draft })
      .first();
    return row?.id ?? null;
  }

  /** Null when this author already has a draft of the page. */
  async create(
    pageId: string,
    author: { readonly id: string; readonly tokenId: null | string },
    edit: Required<ProposalEdit>,
  ): Promise<null | string> {
    try {
      const created = await this.prisma.models.PageProposal.create({
        ...toColumns(edit),
        authorId: author.id,
        authorTokenId: author.tokenId,
        baseContent: proposalTextSchema.json.parse(edit.base.content),
        baseTitle: edit.base.title,
        baseValues: proposalTextSchema.json.parse(edit.base.values),
        pageId,
      });
      return created.id;
    } catch (error) {
      if (isUniqueViolation(error)) return null;
      throw error;
    }
  }

  /** False when the proposal changed since `revision` was read. */
  async update(
    proposalId: string,
    revision: number,
    edit: ProposalEdit,
    notices: readonly ReviewNotice[] = [],
  ): Promise<boolean> {
    const base =
      edit.base === undefined
        ? {}
        : {
            baseContent: proposalTextSchema.json.parse(edit.base.content),
            baseTitle: edit.base.title,
            baseValues: proposalTextSchema.json.parse(edit.base.values),
          };
    // Applying claims the proposal without moving its revision, so the state is checked here too.
    return this.prisma.transaction(async (transaction) => {
      const updated = await this.prisma
        .modelsFor(transaction)
        .PageProposal.where({ id: proposalId, revision })
        .where((proposal) => proposal.status.in([...PAGE_PROPOSAL_EDITABLE_STATUSES]))
        .updateFirst({ ...toColumns(edit), ...base, revision: revision + 1 });
      if (updated === null) return false;
      await this.notices.tell(notices, transaction);
      return true;
    });
  }

  /** False when the proposal is no longer in one of the states it can move from. */
  async move(
    proposalId: string,
    revision: number,
    { from, to }: ProposalTransition,
    stamps: { readonly appliedById?: null | string; readonly closedAt?: Date | null; readonly sentAt?: Date } = {},
    notices: readonly ReviewNotice[] = [],
  ): Promise<boolean> {
    return this.prisma.transaction(async (transaction) => {
      const updated = await this.prisma
        .modelsFor(transaction)
        .PageProposal.where({ id: proposalId, revision })
        .where((proposal) => proposal.status.in([...from]))
        .updateFirst({ ...stamps, status: to, updatedAt: new Date() });
      if (updated === null) return false;
      await this.notices.tell(notices, transaction);
      return true;
    });
  }

  async deleteDraft(proposalId: string): Promise<void> {
    await this.prisma.models.PageProposal.where({ id: proposalId, status: PAGE_PROPOSAL_STATUS.draft }).deleteFirst();
  }

  async readAnswers(proposalId: string): Promise<readonly StoredProposalAnswer[]> {
    const rows = await this.prisma.models.PageProposalReview.where({ proposalId })
      .include('user', (user) => user.select('name'))
      .orderBy((answer) => answer.createdAt.asc())
      .all();
    return rows.map(({ user, ...row }) => ({ ...row, name: user?.name ?? '' }));
  }

  /**
   * Stores an answer and what it does to the proposal in one step, so nobody applies it in between. False when it
   * changed or closed since it was read.
   */
  async addAnswer(
    proposalId: string,
    { comment, decision, revision }: ProposalAnswerInput,
    by: { readonly tokenId: null | string; readonly userId: string },
    outcome: ProposalAnswerOutcome,
    notices: readonly ReviewNotice[],
  ): Promise<boolean> {
    return this.prisma.transaction(async (transaction) => {
      const claimed = await this.prisma
        .modelsFor(transaction)
        .PageProposal.where({ id: proposalId, revision })
        .where((proposal) => proposal.status.in([...PAGE_PROPOSAL_ANSWERABLE_STATUSES]))
        .updateFirst({ ...outcome, updatedAt: new Date() });
      if (claimed === null) return false;
      await this.prisma.modelsFor(transaction).PageProposalReview.create({
        comment,
        decidedByTokenId: by.tokenId,
        decision,
        proposalId,
        proposalRevision: revision,
        userId: by.userId,
      });
      await this.notices.tell(notices, transaction);
      return true;
    });
  }

  async readRemarks(proposalId: string): Promise<readonly PageProposalRemark[]> {
    const rows = await this.prisma.models.PageProposalComment.where({ proposalId })
      .include('author', (author) => author.select('name'))
      .orderBy((remark) => remark.createdAt.asc())
      .all();
    return rows.map(({ author, createdAt, ...row }) => ({
      authorId: row.authorId,
      authorName: author?.name ?? '',
      blockId: row.blockId,
      body: row.body,
      createdAt: createdAt.toISOString(),
      id: row.id,
      parentId: row.parentId,
    }));
  }

  async addRemark(proposalId: string, authorId: string, remark: ProposalRemarkInput): Promise<void> {
    await this.prisma.models.PageProposalComment.create({ ...remark, authorId, proposalId });
  }

  private toProposal(
    row: Record<string, unknown> & { readonly author: null | { readonly name: string } },
  ): StoredProposal {
    const stored = proposalTextSchema.row.parse(row);
    return {
      authorId: stored.authorId,
      authorName: row.author?.name ?? '',
      authorTokenId: stored.authorTokenId,
      base: { content: stored.baseContent, title: stored.baseTitle, values: stored.baseValues },
      createdAt: stored.createdAt,
      id: stored.id,
      label: stored.label,
      pageId: stored.pageId,
      proposed: { content: stored.content, title: stored.title, values: stored.values },
      reason: stored.reason,
      revision: stored.revision,
      sentAt: stored.sentAt,
      status: stored.status,
      trashes: stored.trashes,
    };
  }
}
