import { Inject, Injectable } from '@nestjs/common';
import {
  NOTIFICATION_KIND,
  PAGE_APPROVERS_MAX,
  PAGE_REVIEW_DECISION,
  PAGE_REVIEW_STATUS,
  type PageReview,
  type PageReviewEvent,
  Result,
  resolvePageVerificationStatus,
  USER_ROLE,
  type UserRole,
} from '@neuma/shared';
import { BlockAccessRepository } from '../../common/infrastructure/persistence/block-access.repository';
import { PAGE_REPOSITORY } from './constants/pages.constants';
import {
  PageAccessDeniedError,
  PageApprovalRequiredError,
  PageApproverDecisionForbiddenError,
  PageApproverInvalidError,
  PageReviewOutdatedError,
} from './domain/page.error';
import {
  canManagePageReview,
  canSeePendingReview,
  haveAllAccepted,
  isPageProtectedByReview,
  resolvePageReviewStatus,
  settleApprover,
  shouldProtectPage,
} from './domain/page.review.domain';
import type { PageReviewSubject, PageReviewViewer } from './domain/page.review.domain.types';
import { listNotices, planApproverChange } from './domain/page.review.notice.domain';
import type { PageReviewTrail } from './domain/page.review.notice.domain.types';
import { PageReviewLock } from './infrastructure/persistence/page.review.lock';
import { PageReviewRepository } from './infrastructure/persistence/page.review.repository';
import { PagesService } from './pages.service';
import type {
  PageApprovalDecision,
  PageApproverRequest,
  PageReviewFailure,
  PageUnderReview,
} from './types/page.review.types';
import type { PageRepositoryContract, PageSummary } from './types/page.types';
import { computePageRevision } from './utils/page.revision.utils';

const isExpired = ({ verificationExpiresAt, verifiedAt }: PageReviewSubject): boolean =>
  resolvePageVerificationStatus(verifiedAt, verificationExpiresAt, new Date()) === 'EXPIRED';

@Injectable()
export class PageReviewService {
  constructor(
    private readonly reviews: PageReviewRepository,
    private readonly blockAccess: BlockAccessRepository,
    private readonly pagesService: PagesService,
    @Inject(PAGE_REPOSITORY) private readonly pageRepository: PageRepositoryContract,
    private readonly lock: PageReviewLock,
  ) {}

  async read(pageId: string, viewer: PageReviewViewer): Promise<Result<PageReview, PageAccessDeniedError>> {
    const page = await this.readPage(pageId, viewer);
    if (page === null) return Result.fail(new PageAccessDeniedError());
    return Result.ok(await this.hideUnsettled(await this.describe(page, viewer), pageId, viewer));
  }

  /**
   * Who answers for the page and whether it is protected, or null for whoever cannot read all of it. An approver who
   * lost access is still asked for, so taking access away never lowers who must approve; a deactivated one is not.
   */
  async readStanding(
    pageId: string,
    viewer: PageReviewViewer,
  ): Promise<null | { approvers: { name: string; userId: string }[]; isProtected: boolean }> {
    const page = await this.readPage(pageId, viewer);
    if (page === null || !(await this.canAllRead([viewer.userId], page, viewer.workspaceId))) return null;
    const stored = await this.reviews.readApprovers(pageId);
    const people = await this.reviews.readPeople(
      stored.map(({ userId }) => userId),
      viewer.workspaceId,
    );
    const active = new Set(people.map(({ id }) => id));
    return {
      approvers: stored.filter(({ userId }) => active.has(userId)).map(({ name, userId }) => ({ name, userId })),
      isProtected: isPageProtectedByReview(page.subject, stored.length),
    };
  }

  async setApprovers(
    pageId: string,
    request: PageApproverRequest,
    viewer: PageReviewViewer,
  ): Promise<Result<PageReview, PageReviewFailure>> {
    return this.oneAtATime(pageId, () => this.setApproversHeld(pageId, request, viewer));
  }

  private async setApproversHeld(
    pageId: string,
    request: PageApproverRequest,
    viewer: PageReviewViewer,
  ): Promise<Result<PageReview, PageReviewFailure>> {
    const page = await this.readPage(pageId, viewer);
    if (page === null || viewer.role === USER_ROLE.CLIENT || !canManagePageReview(page.subject, viewer)) {
      return Result.fail(new PageAccessDeniedError());
    }
    const approverIds = [...new Set(request.approverIds)];
    if (request.mayRemoveApprovers === false && (await this.leavesSomebodyOut(pageId, approverIds))) {
      return Result.fail(new PageAccessDeniedError());
    }
    if (!(await this.canAllRead(approverIds, page, viewer.workspaceId))) {
      return Result.fail(new PageApproverInvalidError());
    }
    const trail = await this.planTrail(pageId, approverIds, viewer, false);
    if (approverIds.length === 0) {
      await this.reviews.clearApprovers(pageId, trail);
      return Result.ok(await this.describe(page, viewer));
    }
    const list = {
      approverIds,
      ask: { expiresAt: request.expiresAt, requestedById: viewer.userId },
      isAskedAgain: isExpired(page.subject),
    };
    await this.reviews.saveApprovers(pageId, list, trail);
    if (request.acceptsForSelf && approverIds.includes(viewer.userId)) {
      await this.record(pageId, viewer, { accepted: true, revision: page.revision });
    }
    return this.settle(pageId, viewer);
  }

  async decide(
    pageId: string,
    decision: PageApprovalDecision,
    viewer: PageReviewViewer,
  ): Promise<Result<PageReview, PageReviewFailure>> {
    return this.oneAtATime(pageId, () => this.decideHeld(pageId, decision, viewer));
  }

  private async decideHeld(
    pageId: string,
    decision: PageApprovalDecision,
    viewer: PageReviewViewer,
  ): Promise<Result<PageReview, PageReviewFailure>> {
    const page = await this.readPage(pageId, viewer);
    if (page === null) return Result.fail(new PageAccessDeniedError());
    const approvers = await this.reviews.readApprovers(pageId);
    const isApprover = approvers.some((approver) => approver.userId === viewer.userId);
    if (!isApprover || !(await this.canAllRead([viewer.userId], page, viewer.workspaceId))) {
      return Result.fail(new PageApproverDecisionForbiddenError());
    }
    if (decision.revision !== page.revision) return Result.fail(new PageReviewOutdatedError());
    await this.record(pageId, viewer, decision);
    return this.settle(pageId, viewer);
  }

  /** Changing the seal by hand: with approvers nobody gives it, and only they or a manager take it off. */
  async setVerification(
    pageId: string,
    isVerified: boolean,
    expiresAt: null | string | undefined,
    viewer: PageReviewViewer,
  ): Promise<Result<PageSummary, PageAccessDeniedError | PageApprovalRequiredError | PageReviewOutdatedError>> {
    return this.oneAtATime(pageId, () => this.setVerificationHeld(pageId, isVerified, expiresAt, viewer));
  }

  private async setVerificationHeld(
    pageId: string,
    isVerified: boolean,
    expiresAt: null | string | undefined,
    viewer: PageReviewViewer,
  ): Promise<Result<PageSummary, PageAccessDeniedError | PageApprovalRequiredError>> {
    const approvers = await this.reviews.readApprovers(pageId);
    if (approvers.length > 0) {
      if (isVerified) return Result.fail(new PageApprovalRequiredError());
      const page = await this.readPage(pageId, viewer);
      const isAllowed =
        page !== null &&
        (canManagePageReview(page.subject, viewer) || approvers.some((approver) => approver.userId === viewer.userId));
      if (!isAllowed) return Result.fail(new PageAccessDeniedError());
    }
    const before = await this.reviews.readSubject(pageId, viewer.workspaceId);
    const updated = await this.pagesService.setVerification(
      pageId,
      isVerified,
      expiresAt,
      viewer.userId,
      viewer.workspaceId,
      viewer.role,
    );
    if (updated.isOk() && !isVerified) {
      const wasSealed = before !== null && before.verifiedAt !== null;
      await this.reviews.clearApprovers(pageId, await this.planTrail(pageId, [], viewer, wasSealed));
    }
    return updated;
  }

  /** Who changed the approvers, for whoever may write the page or approves it. */
  async readHistory(
    pageId: string,
    viewer: PageReviewViewer,
  ): Promise<Result<readonly PageReviewEvent[], PageAccessDeniedError>> {
    const standing = viewer.role === USER_ROLE.CLIENT ? null : await this.readStanding(pageId, viewer);
    if (standing === null) return Result.fail(new PageAccessDeniedError());
    const isApprover = standing.approvers.some((approver) => approver.userId === viewer.userId);
    const editable = await this.pageRepository.getEditable(pageId, viewer.workspaceId, viewer.userId, viewer.role);
    return isApprover || editable !== null
      ? Result.ok(await this.reviews.readEvents(pageId))
      : Result.fail(new PageAccessDeniedError());
  }

  private async leavesSomebodyOut(pageId: string, approverIds: readonly string[]): Promise<boolean> {
    const current = await this.reviews.readApprovers(pageId);
    return current.some((approver) => !approverIds.includes(approver.userId));
  }

  private async planTrail(
    pageId: string,
    nextIds: readonly string[],
    viewer: PageReviewViewer,
    isSealRemoval: boolean,
  ): Promise<PageReviewTrail> {
    const previous = await this.reviews.readApprovers(pageId);
    const ask = await this.reviews.readAsk(pageId);
    return planApproverChange({
      actorId: viewer.userId,
      isSealRemoval,
      nextIds,
      pageId,
      previousIds: previous.map((approver) => approver.userId),
      requestedById: ask?.requestedById ?? null,
      tokenId: viewer.tokenId ?? null,
    });
  }

  private async readPage(pageId: string, viewer: PageReviewViewer): Promise<null | PageUnderReview> {
    const subject = await this.reviews.readSubject(pageId, viewer.workspaceId);
    if (subject === null) return null;
    const readable = await this.blockAccess.findReadableBlockIds([pageId], viewer);
    if (!readable.has(pageId)) return null;
    const blocks = await this.reviews.readPageBlocks(pageId);
    return { blockIds: blocks.map((block) => block.id), revision: computePageRevision(pageId, blocks), subject };
  }

  private async canAllRead(userIds: readonly string[], page: PageUnderReview, workspaceId: string): Promise<boolean> {
    if (userIds.length > PAGE_APPROVERS_MAX) return false;
    const people = await this.reviews.readPeople(userIds, workspaceId);
    if (people.length !== userIds.length) return false;
    const readable = await Promise.all(
      people.map((person) =>
        this.blockAccess.findReadableBlockIds(page.blockIds, { role: person.role, userId: person.id, workspaceId }),
      ),
    );
    return readable.every((ids) => ids.size === page.blockIds.length);
  }

  private async record(
    pageId: string,
    viewer: PageReviewViewer,
    { accepted, revision }: PageApprovalDecision,
  ): Promise<void> {
    const ask = accepted ? null : await this.reviews.readAsk(pageId);
    const toTell = ask === null || ask.requestedById === viewer.userId ? [] : [ask.requestedById];
    const notices = listNotices(toTell, {
      actorId: viewer.userId,
      blockId: pageId,
      kind: NOTIFICATION_KIND.verificationRejected,
    });
    const decision = {
      acceptedRevision: accepted ? revision : null,
      decision: accepted ? PAGE_REVIEW_DECISION.accepted : PAGE_REVIEW_DECISION.rejected,
      tokenId: viewer.tokenId ?? null,
      userId: viewer.userId,
    };
    await this.reviews.recordDecision(pageId, decision, notices);
  }

  /**
   * Gives the seal once everybody has accepted the current text, and takes it off a page somebody has not. It runs
   * after each decision is stored, so of two people answering at once the later one always sees both answers.
   */
  private async settle(pageId: string, viewer: PageReviewViewer): Promise<Result<PageReview, PageReviewFailure>> {
    const page = await this.readPage(pageId, viewer);
    if (page === null) return Result.fail(new PageAccessDeniedError());
    const review = await this.describe(page, viewer);
    const needsSeal = page.subject.verifiedAt === null || isExpired(page.subject);
    const isAccepted = haveAllAccepted(review.approvers);
    // Written before the seal moves, so the page is never left open between one and the other.
    await this.reviews.setProtection(pageId, shouldProtectPage(page.subject, review.approvers));
    if (needsSeal === isAccepted) await this.stampSeal(pageId, viewer, isAccepted);
    if (needsSeal && isAccepted) await this.withdrawIfEdited(page, viewer);
    const settled = await this.readPage(pageId, viewer);
    if (settled === null) return Result.fail(new PageAccessDeniedError());
    return Result.ok(await this.describe(settled, viewer));
  }

  /** Stamped in the name of whoever asked, through the same path as any other change to the page. */
  private async stampSeal(pageId: string, viewer: PageReviewViewer, isSealed: boolean): Promise<void> {
    const ask = await this.reviews.readAsk(pageId);
    if (ask === null) return;
    const [requester] = await this.reviews.readPeople([ask.requestedById], viewer.workspaceId);
    const expiresAt = isSealed ? ask.expiresAt : null;
    const stamp = (userId: string, role: UserRole) =>
      this.pageRepository.setVerification(pageId, isSealed, expiresAt, userId, viewer.workspaceId, role);
    if (requester !== undefined && (await stamp(requester.id, requester.role)) !== null) return;
    // Whoever asked may have left or lost access; the last answer still has to count.
    await stamp(viewer.userId, viewer.role);
  }

  /** An edit can land between reading the accepted text and protecting it; that text got no seal. */
  private async withdrawIfEdited(read: PageUnderReview, viewer: PageReviewViewer): Promise<void> {
    const current = await this.readPage(read.subject.id, viewer);
    if (current === null || current.revision === read.revision) return;
    await this.stampSeal(read.subject.id, viewer, false);
    await this.reviews.setProtection(read.subject.id, read.subject.reviewProtectedAt !== null);
  }

  private async oneAtATime<Value, Failure>(
    pageId: string,
    work: () => Promise<Result<Value, Failure>>,
  ): Promise<Result<Value, Failure | PageReviewOutdatedError>> {
    const held = await this.lock.holding(pageId, work);
    return held === null ? Result.fail(new PageReviewOutdatedError()) : held.value;
  }

  private async hideUnsettled(review: PageReview, pageId: string, viewer: PageReviewViewer): Promise<PageReview> {
    if (review.status === PAGE_REVIEW_STATUS.verified || review.status === PAGE_REVIEW_STATUS.none) return review;
    const editable =
      viewer.role === USER_ROLE.CLIENT
        ? null
        : await this.pageRepository.getEditable(pageId, viewer.workspaceId, viewer.userId, viewer.role);
    const isShown = canSeePendingReview({
      canManage: review.canManage,
      canWrite: editable !== null,
      isApprover: review.canDecide,
      isRequester: review.requestedById === viewer.userId,
    });
    return isShown
      ? review
      : { ...review, approvers: [], expiresAt: null, requestedById: null, status: PAGE_REVIEW_STATUS.none };
  }

  private async describe(page: PageUnderReview, viewer: PageReviewViewer): Promise<PageReview> {
    const { revision, subject } = page;
    const stored = await this.reviews.readApprovers(subject.id);
    const ask = await this.reviews.readAsk(subject.id);
    const isSealed = subject.verifiedAt !== null;
    const approvers = stored.map((approver) =>
      isSealed && !isExpired(subject)
        ? settleApprover(approver, approver.acceptedRevision ?? revision)
        : settleApprover(approver, revision),
    );
    const isAwaitingRenewal = isExpired(subject) && !haveAllAccepted(approvers);
    return {
      approvers,
      canDecide: approvers.some((approver) => approver.userId === viewer.userId),
      canManage: canManagePageReview(subject, viewer),
      expiresAt: ask?.expiresAt ?? null,
      isProtected: isPageProtectedByReview(subject, approvers.length),
      requestedById: ask?.requestedById ?? null,
      revision,
      status: resolvePageReviewStatus(isAwaitingRenewal ? null : subject.verifiedAt, approvers),
    };
  }
}
