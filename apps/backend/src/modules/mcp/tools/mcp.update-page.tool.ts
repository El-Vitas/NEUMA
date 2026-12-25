import { ACCESS_TOKEN_PERMISSIONS, type AccessTokenPlace, type PageIcon } from '@neuma/shared';
import {
  MCP_NOTHING_TO_CHANGE_MESSAGE,
  MCP_PAGE_APPROVE_REFUSED_MESSAGE,
  MCP_PAGE_MANAGE_REFUSED_MESSAGE,
  MCP_TOOL_NAMES,
} from '../constants/mcp.constants';
import { McpToolError } from '../infrastructure/errors/mcp.tool.error';
import { runMcpWrite } from '../lib/mcp.actions.lib';
import { requireMcpAgentRuleRevisions } from '../lib/mcp.agent-rules.lib';
import { requireMcpRowChangeAllowed } from '../lib/mcp.collections.lib';
import {
  canMcpAct,
  explainMcpRefusal,
  openMcpPage,
  readMcpPageId,
  requireMcpInput,
  requireMcpSuccess,
} from '../lib/mcp.page-access.lib';
import { readMcpPageIcon } from '../lib/mcp.page-icon.lib';
import { describeMcpManagedPage, findMcpPerson, formatMcpManagedPageText } from '../lib/mcp.page-management.lib';
import { readMcpReviewViewer } from '../lib/mcp.page-review.lib';
import { readMcpActor } from '../lib/mcp.tool.lib';
import { managedPageOutputSchema, updatePageInputSchema } from '../schemas/mcp.pages.schemas';
import type {
  McpManagedPage,
  McpManagedPageOutput,
  McpPageStep,
  McpUpdatePageInput,
} from '../types/mcp.page-management.types';
import type { McpCall, McpServerDependencies, McpToolDefinition, McpWriteSession } from '../types/mcp.types';

const readOwnerId = async (
  dependencies: McpServerDependencies,
  call: McpCall,
  owner: string | null,
): Promise<string | null> =>
  owner === null ? null : findMcpPerson(await dependencies.people.listAssignableMembers(call.workspace.id), owner).id;

const asksToManage = (input: McpUpdatePageInput): boolean =>
  [input.locked, input.verified, input.owner, input.guideSummary, input.guides].some((change) => change !== undefined);

/**
 * Locking, verifying and assigning an owner need their own token permission; write is
 * not enough. Checked up front so a mixed request is not left half applied.
 */
const requireManaging = (call: McpCall, place: AccessTokenPlace, input: McpUpdatePageInput): void => {
  if (!asksToManage(input)) return;
  if (!canMcpAct(call, place, ACCESS_TOKEN_PERMISSIONS.pagesManage))
    throw new McpToolError(MCP_PAGE_MANAGE_REFUSED_MESSAGE);
};

/** Removing the seal of a page with approvers also removes them, so it takes the permission to approve. */
const requireApprovingToUnseal = async (
  dependencies: McpServerDependencies,
  call: McpCall,
  { pageId, place }: { readonly pageId: string; readonly place: AccessTokenPlace },
  { verified }: McpUpdatePageInput,
): Promise<void> => {
  if (verified !== false || canMcpAct(call, place, ACCESS_TOKEN_PERMISSIONS.pagesApprove)) return;
  const review = requireMcpSuccess(await dependencies.reviews.read(pageId, readMcpReviewViewer(call)));
  if (review.approvers.length > 0) throw new McpToolError(MCP_PAGE_APPROVE_REFUSED_MESSAGE);
};

/** Validated before anything changes: validating at its own step would run after the title changed. */
const readIcon = (icon: McpUpdatePageInput['icon']): PageIcon | null | undefined =>
  icon === undefined || icon === null ? icon : requireMcpInput(readMcpPageIcon(icon));

const planGuideSteps = (
  dependencies: McpServerDependencies,
  call: McpCall,
  pageId: string,
  { guides, guideSummary }: McpUpdatePageInput,
): (McpPageStep | null)[] => {
  const { pages } = dependencies;
  const onPage = { ...readMcpActor(call), pageId };
  const guideIds = guides?.pages.map(readMcpPageId) ?? [];
  return [
    guideSummary === undefined
      ? null
      : { apply: () => pages.setAgentGuide({ ...onPage, summary: guideSummary }), name: 'guide' },
    guides === undefined
      ? null
      : {
          apply: () => pages.setAgentGuides({ ...onPage, guideIds, scope: guides.scope }),
          name: 'attached guides',
        },
  ];
};

/** Requested changes in a conflict-free order: unlock first, since a locked page cannot be renamed, and lock last. */
const planSteps = async (
  dependencies: McpServerDependencies,
  call: McpCall,
  pageId: string,
  input: McpUpdatePageInput,
): Promise<McpPageStep[]> => {
  const { pages } = dependencies;
  const onPage = { ...readMcpActor(call), pageId };
  const { title } = input;
  if (input.verifiedUntil !== undefined && input.verified !== true)
    throw new McpToolError('verifiedUntil goes with verified: true.');
  const icon = readIcon(input.icon);
  const ownerId = input.owner === undefined ? undefined : await readOwnerId(dependencies, call, input.owner);
  const steps: (McpPageStep | null)[] = [
    input.locked === false ? { apply: () => pages.setLocked({ ...onPage, locked: false }), name: 'unlocked' } : null,
    title === undefined ? null : { apply: () => pages.rename({ ...onPage, title }), name: 'title' },
    icon === undefined ? null : { apply: () => pages.updateIcon({ ...onPage, icon }), name: 'icon' },
    input.removeCover === true
      ? { apply: () => pages.updateCover({ ...onPage, cover: null }), name: 'cover removed' }
      : null,
    input.verified === undefined
      ? null
      : {
          apply: () =>
            pages.setVerification({ ...onPage, expiresAt: input.verifiedUntil, verified: input.verified === true }),
          name: input.verified ? 'verified' : 'verification removed',
        },
    ownerId === undefined ? null : { apply: () => pages.setOwner({ ...onPage, ownerId }), name: 'owner' },
    ...planGuideSteps(dependencies, call, pageId, input),
    input.locked === true ? { apply: () => pages.setLocked({ ...onPage, locked: true }), name: 'locked' } : null,
  ];
  return steps.filter((step) => step !== null);
};

/** If a step is rejected the earlier ones stay applied, and the result says which. */
const applySteps = async (steps: readonly McpPageStep[]): Promise<{ changed: string[]; page: McpManagedPage }> => {
  const changed: string[] = [];
  let page: McpManagedPage | null = null;
  for (const step of steps) {
    const result = await step.apply();
    if (result.isFail()) {
      const before = changed.length === 0 ? '' : ` Already changed before that: ${changed.join(', ')}.`;
      throw new McpToolError(`${explainMcpRefusal(result.getError())}${before}`);
    }
    changed.push(step.name);
    page = result.getValue();
  }
  if (page === null) throw new McpToolError(MCP_NOTHING_TO_CHANGE_MESSAGE);
  return { changed, page };
};

const updatePage = async (
  dependencies: McpServerDependencies,
  input: McpUpdatePageInput,
  { call, record }: McpWriteSession,
): Promise<McpManagedPageOutput> => {
  const { page, place } = await openMcpPage(
    dependencies,
    call,
    readMcpPageId(input.page),
    ACCESS_TOKEN_PERMISSIONS.pagesWrite,
  );
  requireManaging(call, place, input);
  await requireApprovingToUnseal(dependencies, call, { pageId: page.id, place }, input);
  await requireMcpAgentRuleRevisions(dependencies, call, [{ pageId: page.id }], input.ruleRevisions);
  if (input.title !== undefined)
    await requireMcpRowChangeAllowed(dependencies, call, { parentId: page.parentId, place });
  const steps = await planSteps(dependencies, call, page.id, input);
  if (steps.length === 0) throw new McpToolError(MCP_NOTHING_TO_CHANGE_MESSAGE);
  const request = {
    blockIds: [],
    detail: { changes: steps.map((step) => step.name) },
    pageId: page.id,
    tool: MCP_TOOL_NAMES.updatePage,
  };
  const done = await record(request, () => applySteps(steps));
  return { changed: done.changed, page: describeMcpManagedPage(dependencies, call, { page: done.page, place }) };
};

export const updatePageTool: McpToolDefinition = {
  name: MCP_TOOL_NAMES.updatePage,
  register: (server, dependencies) => {
    server.registerTool(
      MCP_TOOL_NAMES.updatePage,
      {
        description:
          'Change a whole page the way its menu does: its title, its icon (an emoji or a symbol of Neuma), take its cover off, make it a guide for agents or choose the guides that apply from it (administrators only), lock or unlock it, vouch for it as up to date (optionally until a day), or give it an owner who answers for it. Guides, locking, vouching and giving an owner need the token to be allowed to manage pages there, apart from writing. What it says is changed with the block tools.',
        inputSchema: updatePageInputSchema,
        outputSchema: managedPageOutputSchema,
      },
      async (input) =>
        runMcpWrite(
          dependencies,
          { target: input.page, tool: MCP_TOOL_NAMES.updatePage },
          (session) => updatePage(dependencies, input, session),
          formatMcpManagedPageText,
        ),
    );
  },
  requires: [ACCESS_TOKEN_PERMISSIONS.pagesWrite],
};
