import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  diffPageDocument,
  givePageBlocksTheirIds,
  NOTIFICATION_KIND,
  PAGE_PROPOSAL_DECISION,
  PAGE_PROPOSAL_STATUS,
  type PageProposal,
  type PageProposalSummary,
  Result,
} from '@neuma/shared';
import {
  PageAccessDeniedError,
  PageBlockEditError,
  PageLockedError,
  PageProposalCommentRequiredError,
  PageProposalForbiddenError,
  PageProposalNotFoundError,
  PageProposalStateError,
  PageReviewOutdatedError,
} from './domain/page.error';
import {
  canEditProposal,
  canSendProposal,
  isProposalAwaitingAnswers,
  isProposalReady,
  listMissingApprovals,
  listRequiredApprovers,
} from './domain/page.proposal.domain';
import type { PageReviewViewer } from './domain/page.review.domain.types';
import { listNotices } from './domain/page.review.notice.domain';
import type { ReviewNotice } from './domain/page.review.notice.domain.types';
import { PageBlockWriter } from './infrastructure/persistence/page.block.writer';
import { PageProposalRepository } from './infrastructure/persistence/page.proposal.repository';
import { PageReviewLock } from './infrastructure/persistence/page.review.lock';
import { PageVersionRepository } from './infrastructure/persistence/page.version.repository';
import { applyProposalOn, listValueChanges, redoProposalOn } from './lib/page.proposal.lib';
import { PageProposalScopeReader } from './page.proposal.scope';
import { PagesService } from './pages.service';
import type {
  OpenedProposal,
  PageProposalFailure,
  ProposalAnswerInput,
  ProposalAnswerOutcome,
  ProposalDraft,
  ProposalEdit,
  ProposalPageText,
  ProposalRemarkInput,
  ProposalScope,
  StoredProposal,
  StoredProposalSummary,
} from './types/page.proposal.types';

const isApprover = (scope: ProposalScope, userId: string): boolean =>
  scope.approvers.some((approver) => approver.userId === userId);

/** A draft is its author's alone; once sent, those who can write the page or approve it see it too. */
const canSee = ({ authorId, status }: StoredProposal, scope: ProposalScope, userId: string): boolean =>
  authorId === userId || (status !== PAGE_PROPOSAL_STATUS.draft && (scope.canWrite || isApprover(scope, userId)));

const describeOutcome = (decision: ProposalAnswerInput['decision']): ProposalAnswerOutcome => {
  if (decision === PAGE_PROPOSAL_DECISION.approved) return {};
  const isRejection = decision === PAGE_PROPOSAL_DECISION.rejected;
  const status = isRejection ? PAGE_PROPOSAL_STATUS.rejected : PAGE_PROPOSAL_STATUS.changesRequested;
  return { closedAt: isRejection ? new Date() : null, status };
};

const toSummary = (proposal: StoredProposalSummary): PageProposalSummary => ({
  authorId: proposal.authorId,
  authorName: proposal.authorName,
  createdAt: proposal.createdAt.toISOString(),
  id: proposal.id,
  isByAgent: proposal.authorTokenId !== null,
  label: proposal.label,
  revision: proposal.revision,
  sentAt: proposal.sentAt?.toISOString() ?? null,
  status: proposal.status,
});

@Injectable()
export class PageProposalService {
  constructor(
    private readonly proposals: PageProposalRepository,
    private readonly scopes: PageProposalScopeReader,
    private readonly pagesService: PagesService,
    private readonly blockWriter: PageBlockWriter,
    private readonly versions: PageVersionRepository,
    private readonly lock: PageReviewLock,
  ) {}

  async list(
    pageId: string,
    viewer: PageReviewViewer,
  ): Promise<Result<readonly PageProposalSummary[], PageProposalFailure>> {
    const scope = await this.scopes.read(pageId, viewer);
    if (scope === null) return Result.fail(new PageAccessDeniedError());
    const seesOthers = scope.canWrite || isApprover(scope, viewer.userId);
    const listed = await this.proposals.list(pageId, viewer.userId, seesOthers);
    return Result.ok(listed.map(toSummary));
  }

  async read(
    pageId: string,
    proposalId: string,
    viewer: PageReviewViewer,
  ): Promise<Result<PageProposal, PageProposalFailure>> {
    const opened = await this.open(pageId, proposalId, viewer);
    return opened.isFail() ? Result.fail(opened.getError()) : Result.ok(await this.describe(opened.getValue(), viewer));
  }

  /** Writes into the author's draft of the page, starting it when there is none. */
  async write(
    pageId: string,
    draft: ProposalDraft,
    viewer: PageReviewViewer,
  ): Promise<Result<PageProposal, PageProposalFailure>> {
    const scope = await this.scopes.read(pageId, viewer);
    if (!scope?.canWrite) return Result.fail(new PageAccessDeniedError());
    if (scope.isLocked) return Result.fail(new PageLockedError());
    const draftId = await this.proposals.findDraftId(pageId, viewer.userId);
    if (draftId !== null) return this.revise(pageId, draftId, draft, viewer);
    const empty = { label: '', proposed: scope.current, reason: '', trashes: false };
    const edit = await this.writeOver(pageId, scope, empty, draft, viewer);
    if (edit.isFail()) return Result.fail(edit.getError());
    const author = { id: viewer.userId, tokenId: viewer.tokenId ?? null };
    const created = await this.proposals.create(pageId, author, { ...edit.getValue(), base: scope.current });
    // Null when the same person started one at the same moment; this change goes into that draft.
    return created === null ? this.write(pageId, draft, viewer) : this.read(pageId, created, viewer);
  }

  async revise(
    pageId: string,
    proposalId: string,
    draft: ProposalDraft,
    viewer: PageReviewViewer,
  ): Promise<Result<PageProposal, PageProposalFailure>> {
    const opened = await this.openOwn(pageId, proposalId, viewer);
    if (opened.isFail()) return Result.fail(opened.getError());
    const { proposal, scope } = opened.getValue();
    const edit = await this.writeOver(pageId, scope, proposal, draft, viewer);
    if (edit.isFail()) return Result.fail(edit.getError());
    const notices = await this.listAskedAgain(proposal, viewer);
    const isSaved = await this.proposals.update(proposalId, proposal.revision, edit.getValue(), notices);
    return isSaved ? this.read(pageId, proposalId, viewer) : Result.fail(new PageReviewOutdatedError());
  }

  async send(
    pageId: string,
    proposalId: string,
    viewer: PageReviewViewer,
  ): Promise<Result<PageProposal, PageProposalFailure>> {
    const opened = await this.openOwn(pageId, proposalId, viewer);
    if (opened.isFail()) return Result.fail(opened.getError());
    const { proposal, scope } = opened.getValue();
    if (!canSendProposal(proposal.status)) return Result.fail(new PageProposalStateError('It has already been sent'));
    const notices = listNotices(
      listRequiredApprovers(scope.approvers, proposal.authorId).map(({ userId }) => userId),
      {
        actorId: viewer.userId,
        blockId: pageId,
        kind: NOTIFICATION_KIND.proposalSent,
        note: proposal.label,
      },
    );
    await this.proposals.move(
      proposalId,
      proposal.revision,
      { from: [proposal.status], to: PAGE_PROPOSAL_STATUS.open },
      { sentAt: new Date() },
      notices,
    );
    return this.read(pageId, proposalId, viewer);
  }

  async discard(
    pageId: string,
    proposalId: string,
    viewer: PageReviewViewer,
  ): Promise<Result<void, PageProposalFailure>> {
    const opened = await this.openOwn(pageId, proposalId, viewer);
    if (opened.isFail()) return Result.fail(opened.getError());
    if (opened.getValue().proposal.status !== PAGE_PROPOSAL_STATUS.draft) {
      return Result.fail(new PageProposalStateError('A proposal that was sent stays in the history'));
    }
    await this.proposals.deleteDraft(proposalId);
    return Result.ok(undefined);
  }

  async answer(
    pageId: string,
    proposalId: string,
    input: ProposalAnswerInput,
    viewer: PageReviewViewer,
  ): Promise<Result<PageProposal, PageProposalFailure>> {
    const opened = await this.open(pageId, proposalId, viewer);
    if (opened.isFail()) return Result.fail(opened.getError());
    const { proposal, scope } = opened.getValue();
    if (proposal.authorId === viewer.userId || !isApprover(scope, viewer.userId)) {
      return Result.fail(new PageProposalForbiddenError('Only the approvers of the page answer, and never their own'));
    }
    if (!isProposalAwaitingAnswers(proposal.status)) {
      return Result.fail(new PageProposalStateError('It is not waiting for an answer'));
    }
    if (input.revision !== proposal.revision) return Result.fail(new PageReviewOutdatedError());
    const isApproval = input.decision === PAGE_PROPOSAL_DECISION.approved;
    if (!isApproval && input.comment.trim() === '') return Result.fail(new PageProposalCommentRequiredError());
    const notices = listNotices([proposal.authorId], {
      actorId: viewer.userId,
      blockId: pageId,
      kind: NOTIFICATION_KIND.proposalAnswered,
      note: input.comment.trim() === '' ? proposal.label : input.comment.trim(),
    });
    const by = { tokenId: viewer.tokenId ?? null, userId: viewer.userId };
    const isStored = await this.proposals.addAnswer(proposalId, input, by, describeOutcome(input.decision), notices);
    return isStored ? this.read(pageId, proposalId, viewer) : Result.fail(new PageReviewOutdatedError());
  }

  async remark(
    pageId: string,
    proposalId: string,
    input: ProposalRemarkInput,
    viewer: PageReviewViewer,
  ): Promise<Result<PageProposal, PageProposalFailure>> {
    const opened = await this.open(pageId, proposalId, viewer);
    if (opened.isFail()) return Result.fail(opened.getError());
    if (input.parentId !== null) {
      const remarks = await this.proposals.readRemarks(proposalId);
      if (!remarks.some(({ id }) => id === input.parentId)) return Result.fail(new PageProposalNotFoundError());
    }
    await this.proposals.addRemark(proposalId, viewer.userId, input);
    return this.read(pageId, proposalId, viewer);
  }

  /** Rewrites the proposal on the page as it is now. A block both changed keeps what the page says. */
  async rebase(
    pageId: string,
    proposalId: string,
    viewer: PageReviewViewer,
  ): Promise<Result<PageProposal, PageProposalFailure>> {
    const opened = await this.openOwn(pageId, proposalId, viewer);
    if (opened.isFail()) return Result.fail(opened.getError());
    const { proposal, scope } = opened.getValue();
    const rewritten = {
      base: scope.current,
      label: proposal.label,
      proposed: redoProposalOn(proposal.base, proposal.proposed, scope.current),
      reason: proposal.reason,
      trashes: proposal.trashes,
    };
    const notices = await this.listAskedAgain(proposal, viewer);
    const isSaved = await this.proposals.update(proposalId, proposal.revision, rewritten, notices);
    return isSaved ? this.read(pageId, proposalId, viewer) : Result.fail(new PageReviewOutdatedError());
  }

  /**
   * Puts an approved proposal on the page. One page takes one proposal at a time: the next one reads the page with
   * the earlier one already on it, instead of writing over it.
   */
  async apply(
    pageId: string,
    proposalId: string,
    revision: number,
    viewer: PageReviewViewer,
  ): Promise<Result<PageProposal, PageProposalFailure>> {
    const applied = await this.lock.holding(pageId, () => this.applyHeld(pageId, proposalId, revision, viewer));
    return applied === null ? Result.fail(new PageReviewOutdatedError()) : applied.value;
  }

  /** The state moves first, so of two people applying it only one writes; a write that fails puts it back. */
  private async applyHeld(
    pageId: string,
    proposalId: string,
    revision: number,
    viewer: PageReviewViewer,
  ): Promise<Result<PageProposal, PageProposalFailure>> {
    const opened = await this.open(pageId, proposalId, viewer);
    if (opened.isFail()) return Result.fail(opened.getError());
    const { proposal, scope } = opened.getValue();
    if (!scope.canWrite) return Result.fail(new PageAccessDeniedError());
    if (scope.isLocked) return Result.fail(new PageLockedError());
    if (revision !== proposal.revision) return Result.fail(new PageReviewOutdatedError());
    const { canApply } = await this.describe(opened.getValue(), viewer);
    const claimed =
      canApply &&
      (await this.proposals.move(
        proposalId,
        revision,
        { from: [PAGE_PROPOSAL_STATUS.open], to: PAGE_PROPOSAL_STATUS.applied },
        { appliedById: viewer.userId, closedAt: new Date() },
      ));
    if (!claimed) return Result.fail(new PageProposalStateError('It cannot be applied as it is'));
    let written: Result<void, PageProposalFailure> | undefined;
    try {
      written = await this.writeOnPage(opened.getValue(), viewer);
    } finally {
      if (written?.isOk() !== true) await this.reopen(proposalId, revision);
    }
    if (written.isFail()) return Result.fail(written.getError());
    // Outside the block above: the page already says it, so a failure here must not reopen the proposal.
    if (!proposal.trashes) await this.versions.record(pageId, viewer.userId, { fold: false, proposalId });
    // Described with the page as it was found: a proposal that trashed it leaves nothing to read again.
    const applied = await this.proposals.find(proposalId, pageId);
    if (applied === null) return Result.fail(new PageProposalNotFoundError());
    return Result.ok(await this.describe({ proposal: applied, scope }, viewer));
  }

  private async open(
    pageId: string,
    proposalId: string,
    viewer: PageReviewViewer,
  ): Promise<Result<OpenedProposal, PageProposalFailure>> {
    const scope = await this.scopes.read(pageId, viewer);
    const proposal = scope === null ? null : await this.proposals.find(proposalId, pageId);
    if (scope === null || proposal === null || !canSee(proposal, scope, viewer.userId)) {
      return Result.fail(new PageProposalNotFoundError());
    }
    return Result.ok({ proposal, scope });
  }

  /** Only whoever wrote a proposal changes it, and only while it is open to changes. */
  private async openOwn(
    pageId: string,
    proposalId: string,
    viewer: PageReviewViewer,
  ): Promise<Result<OpenedProposal, PageProposalFailure>> {
    const opened = await this.open(pageId, proposalId, viewer);
    if (opened.isFail()) return opened;
    const { proposal, scope } = opened.getValue();
    if (proposal.authorId !== viewer.userId || !scope.canWrite) {
      return Result.fail(new PageProposalForbiddenError('Only its author changes a proposal'));
    }
    return canEditProposal(proposal.status)
      ? opened
      : Result.fail(new PageProposalStateError('It is closed and stays as it was'));
  }

  private async writeOver(
    pageId: string,
    scope: ProposalScope,
    previous: Omit<ProposalEdit, 'base'>,
    draft: ProposalDraft,
    viewer: PageReviewViewer,
  ): Promise<Result<ProposalEdit, PageProposalFailure>> {
    const content = await this.readContent(pageId, scope, previous.proposed, draft, viewer);
    if (content.isFail()) return Result.fail(content.getError());
    return Result.ok({
      label: draft.label ?? previous.label,
      proposed: {
        content: content.getValue(),
        title: draft.title ?? previous.proposed.title,
        values: { ...previous.proposed.values, ...draft.values },
      },
      reason: draft.reason ?? previous.reason,
      trashes: draft.trashes ?? previous.trashes,
    });
  }

  private async readContent(
    pageId: string,
    { spaceId }: ProposalScope,
    previous: ProposalPageText,
    draft: ProposalDraft,
    { role, userId, workspaceId }: PageReviewViewer,
  ): Promise<Result<ProposalPageText['content'], PageProposalFailure>> {
    const edited = draft.edit?.(previous.content);
    if (edited?.isFail() === true) return Result.fail(new PageBlockEditError(edited.getError()));
    const content = edited?.getValue() ?? draft.content;
    if (content === undefined) return Result.ok(previous.content);
    const writer = { pageId, role, spaceId, userId, workspaceId };
    const checked = await this.pagesService.authorizeContentWrite(writer, content);
    if (checked.isFail()) return Result.fail(checked.getError());
    return Result.ok(givePageBlocksTheirIds(checked.getValue(), randomUUID));
  }

  /** Changing a proposal somebody already answered asks them again, so they are told. */
  private async listAskedAgain(
    { authorId, id, label, pageId, revision, status }: StoredProposal,
    viewer: PageReviewViewer,
  ): Promise<readonly ReviewNotice[]> {
    if (status !== PAGE_PROPOSAL_STATUS.open) return [];
    const answers = await this.proposals.readAnswers(id);
    const answered = answers.filter((answer) => answer.proposalRevision === revision).map(({ userId }) => userId);
    return listNotices(
      answered.filter((userId) => userId !== authorId),
      { actorId: viewer.userId, blockId: pageId, kind: NOTIFICATION_KIND.proposalSent, note: label },
    );
  }

  private async reopen(proposalId: string, revision: number): Promise<void> {
    await this.proposals.move(
      proposalId,
      revision,
      { from: [PAGE_PROPOSAL_STATUS.applied], to: PAGE_PROPOSAL_STATUS.open },
      { appliedById: null, closedAt: null },
    );
  }

  /** Content, title and values land in one block transaction. */
  private async writeOnPage(
    { proposal, scope }: OpenedProposal,
    viewer: PageReviewViewer,
  ): Promise<Result<void, PageProposalFailure>> {
    const { pageId } = proposal;
    const { role, userId, workspaceId } = viewer;
    if (proposal.trashes) {
      const trashed = await this.pagesService.trash(pageId, userId, workspaceId, proposal.id, role, pageId);
      return trashed.isFail() ? Result.fail(trashed.getError()) : Result.ok(undefined);
    }
    const next = applyProposalOn(proposal.base, proposal.proposed, scope.current);
    const operations = await this.blockWriter.planContent(pageId, { role, userId, workspaceId }, next.content);
    if (operations === null) return Result.fail(new PageAccessDeniedError());
    const written = await this.pagesService.updateProperties({
      extraOperations: operations,
      pageId,
      propertyValues: next.values,
      proposedById: proposal.authorId,
      reviewedPageId: pageId,
      role,
      ...(next.title === scope.current.title ? {} : { title: next.title }),
      updatedById: userId,
      userId,
      workspaceId,
    });
    if (written.isFail()) return Result.fail(written.getError());
    return Result.ok(undefined);
  }

  private async describe({ proposal, scope }: OpenedProposal, viewer: PageReviewViewer): Promise<PageProposal> {
    const { base, proposed, revision, status } = proposal;
    const answers = await this.proposals.readAnswers(proposal.id);
    const required = listRequiredApprovers(scope.approvers, proposal.authorId);
    const missing = listMissingApprovals(required, answers, revision);
    const { conflicts } = canEditProposal(status) ? applyProposalOn(base, proposed, scope.current) : { conflicts: [] };
    /** While it is open it is read against the page of now; once closed, against the one it was written on. */
    const [before, after] = canEditProposal(status)
      ? [scope.current, redoProposalOn(base, proposed, scope.current)]
      : [base, proposed];
    const isAuthor = proposal.authorId === viewer.userId;
    return {
      ...toSummary(proposal),
      answers: answers.map((answer) => ({
        comment: answer.comment,
        createdAt: answer.createdAt.toISOString(),
        decision: answer.decision,
        isByAgent: answer.decidedByTokenId !== null,
        isCurrent: answer.proposalRevision === revision,
        name: answer.name,
        userId: answer.userId,
      })),
      canApply:
        scope.canWrite &&
        !scope.isLocked &&
        isProposalReady({ conflicts, isProtected: scope.isProtected, missing, required, status }),
      canDecide: !isAuthor && isApprover(scope, viewer.userId) && isProposalAwaitingAnswers(status),
      canEdit: isAuthor && scope.canWrite && canEditProposal(status),
      changes: diffPageDocument(before.content, after.content),
      comments: await this.proposals.readRemarks(proposal.id),
      conflicts,
      draft:
        isAuthor && scope.canWrite && canEditProposal(status)
          ? { content: proposed.content, title: proposed.title }
          : null,
      reason: proposal.reason,
      title: before.title === after.title ? null : { after: after.title, before: before.title },
      trashes: proposal.trashes,
      values: listValueChanges(before.values, after.values),
      waitingFor: isProposalAwaitingAnswers(status) ? missing : [],
    };
  }
}
