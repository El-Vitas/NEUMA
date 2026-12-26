import { isDeepStrictEqual } from 'node:util';
import { Inject, Injectable } from '@nestjs/common';
import { pageContentSchema } from '@neuma/shared';
import { PinoLogger } from 'nestjs-pino';
import { readBlockTitle } from '../../../../common/domain/block-access.domain';
import { requireRow } from '../../../../common/utils/required-row.utils';
import { PrismaService } from '../../../../prisma/prisma.service';
import { buildPageDocument } from '../../domain/page.document.domain';
import { isSameEditingStretch } from '../../domain/page.version.domain';
import { pageStoredJsonSchema } from '../../schemas/page.block.schemas';
import type { PageVersionListing, PageVersionRecordOptions, PageVersionSnapshot } from '../../types/page.types';
import { PageBlockReader } from './page.block.reader';

/** The history of a page: a photo of its blocks as a document, taken where the page's content changes. */
@Injectable()
export class PageVersionRepository {
  private readonly restoringPages = new Map<string, number>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly blockReader: PageBlockReader,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {}

  /**
   * Runs a restore with folding off for the page. The live save cuts on its own timer, and folding what the restore
   * has just written into the version that precedes it would erase that version. In memory, like the live save.
   */
  async withoutFolding<Outcome>(pageId: string, restore: () => Promise<Outcome>): Promise<Outcome> {
    this.restoringPages.set(pageId, (this.restoringPages.get(pageId) ?? 0) + 1);
    try {
      return await restore();
    } finally {
      const remaining = (this.restoringPages.get(pageId) ?? 1) - 1;
      if (remaining === 0) this.restoringPages.delete(pageId);
      else this.restoringPages.set(pageId, remaining);
    }
  }

  /**
   * Cuts a version when the page now says something other than its latest version. The page block is held while
   * comparing, so concurrent saves cut no duplicate and unchanged content cuts none. Saves by the same person within
   * a few minutes fold into the version they started; its number still moves forward.
   */
  async record(
    pageId: string,
    authorId: string,
    { fold = true, proposalId }: Partial<PageVersionRecordOptions> = {},
  ): Promise<void> {
    await this.prisma.transaction(async (transaction) => {
      const page = await this.blockReader.lockPageBlock(pageId, transaction);
      if (page === null) return;
      const contents = await this.blockReader.readContentBlocks([pageId], transaction);
      const document = buildPageDocument(page, contents.get(pageId) ?? []);
      if (document.isFail()) {
        this.logger.error(
          { pageId },
          'a page version was not cut because the blocks of the page do not make a document',
        );
        return;
      }
      const title = readBlockTitle(page.properties);
      const versions = transaction.orm.public.PageVersion;
      const latest = await versions
        .select('content', 'createdAt', 'createdById', 'id', 'proposalId', 'title', 'version')
        .where({ pageId })
        .orderBy((entry) => entry.version.desc())
        .first();
      if (latest !== null && latest.title === title && isDeepStrictEqual(latest.content, document.getValue())) return;
      const version = {
        content: pageStoredJsonSchema.parse(document.getValue()),
        title,
        version: (latest?.version ?? 0) + 1,
      };
      const canFold = fold && !this.restoringPages.has(pageId);
      // The version a proposal left stays as it was approved: a later edit is a version of its own.
      if (
        canFold &&
        latest !== null &&
        latest.proposalId === null &&
        isSameEditingStretch(latest, authorId, new Date())
      ) {
        requireRow(await versions.where({ id: latest.id }).updateFirst(version), `PageVersion ${latest.id}`);
        return;
      }
      await versions.create({ ...version, createdById: authorId, pageId, proposalId: proposalId ?? null });
    });
  }

  /** Newest first, without the content; reads one entry past `limit` to know whether there are more. */
  async list(pageId: string, cursor: null | number, limit: number): Promise<PageVersionListing> {
    const stored = await this.prisma.models.PageVersion.select(
      'createdAt',
      'createdById',
      'proposalId',
      'title',
      'version',
    )
      .where({ pageId })
      .where((entry) => (cursor === null ? entry.version.gt(0) : entry.version.lt(cursor)))
      .orderBy((entry) => entry.version.desc())
      .limit(limit + 1)
      .all();
    const shown = stored.slice(0, limit);
    const authors = await this.blockReader.readUsers(shown.map((entry) => entry.createdById));
    const labels = await this.readProposalLabels(shown.flatMap(({ proposalId }) => (proposalId ? [proposalId] : [])));
    return {
      items: shown.map((entry) => ({
        author: authors.get(entry.createdById) ?? null,
        createdAt: entry.createdAt,
        proposalLabel: entry.proposalId === null ? null : (labels.get(entry.proposalId) ?? null),
        title: entry.title,
        version: entry.version,
      })),
      nextCursor: stored.length > limit ? (shown.at(-1)?.version ?? null) : null,
    };
  }

  private async readProposalLabels(proposalIds: readonly string[]): Promise<ReadonlyMap<string, string>> {
    if (proposalIds.length === 0) return new Map();
    const rows = await this.prisma.models.PageProposal.select('id', 'label')
      .where((proposal) => proposal.id.in([...proposalIds]))
      .all();
    return new Map(rows.map((row) => [row.id, row.label]));
  }

  async find(pageId: string, version: number): Promise<PageVersionSnapshot | null> {
    const stored = await this.prisma.models.PageVersion.select('content', 'title', 'version')
      .where({ pageId, version })
      .first();
    if (stored === null) return null;
    const content = pageContentSchema.safeParse(stored.content);
    if (!content.success) {
      this.logger.error({ pageId, version }, 'a page version cannot be read by this version of the schema');
      return null;
    }
    return { content: content.data, title: stored.title, version: stored.version };
  }
}
