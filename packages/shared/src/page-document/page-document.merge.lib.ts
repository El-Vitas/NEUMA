import type { PageContent } from '../schemas/page-content.schema.js';
import { PAGE_DOCUMENT_ROOT_KEY as ROOT, PAGE_DOCUMENT_UNNAMED_KEY_PREFIX } from './page-document.constants.js';
import { isPageDocumentBlock, readPageDocumentTree } from './page-document.tree.lib.js';
import type {
  PageBlockChange,
  PageDocumentNodeShape,
  PageDocumentTree,
  PageKeptBlock,
  PageProposalMerge,
} from './page-document.types.js';

type Tree = PageDocumentTree;

/** How many of the kept blocks end before a position, which is where one at that position goes. */
const countEndingBefore = (tails: readonly PageKeptBlock[], position: number): number => {
  let low = 0;
  let high = tails.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if ((tails[middle]?.position ?? position) < position) low = middle + 1;
    else high = middle;
  }
  return low;
};

/** The longest run of blocks that kept their order; whatever is left out of it was moved. */
const listKeptOrder = (before: readonly string[], after: readonly string[]): ReadonlySet<string> => {
  const positions = new Map(before.map((id, index) => [id, index]));
  const tails: PageKeptBlock[] = [];
  for (const id of after) {
    const position = positions.get(id);
    if (position === undefined) continue;
    const length = countEndingBefore(tails, position);
    tails[length] = { id, position, previous: tails[length - 1] };
  }
  const kept = new Set<string>();
  for (let block = tails.at(-1); block !== undefined; block = block.previous) kept.add(block.id);
  return kept;
};

const listMoved = (base: Tree, proposed: Tree): ReadonlySet<string> => {
  const moved = new Set<string>();
  for (const [parentId, { childIds }] of proposed) {
    const stayed = childIds.filter((id) => base.get(id)?.parentId === parentId);
    const kept = listKeptOrder(base.get(parentId)?.childIds ?? [], stayed);
    for (const id of childIds) {
      if (base.has(id) && !kept.has(id)) moved.add(id);
    }
  }
  return moved;
};

const diffTrees = (base: Tree, proposed: Tree): readonly PageBlockChange[] => {
  const moved = listMoved(base, proposed);
  const written = [...proposed].flatMap<PageBlockChange>(([blockId, block]) => {
    if (blockId === ROOT) return [];
    const earlier = base.get(blockId);
    if (earlier === undefined) {
      const isInsideAdded = block.parentId !== ROOT && !base.has(block.parentId);
      return isInsideAdded ? [] : [{ after: block.node, before: null, blockId, kind: 'added' }];
    }
    const isChanged = earlier.own !== block.own;
    if (!isChanged && !moved.has(blockId)) return [];
    return [{ after: block.node, before: earlier.node, blockId, kind: isChanged ? 'changed' : 'moved' }];
  });
  const removed = [...base].flatMap<PageBlockChange>(([blockId, block]) => {
    const isWithin = block.parentId !== ROOT && !proposed.has(block.parentId);
    if (blockId === ROOT || proposed.has(blockId) || isWithin) return [];
    return [{ after: null, before: block.node, blockId, kind: 'removed' }];
  });
  return [...written, ...removed];
};

export const diffPageDocument = (before: PageContent, after: PageContent): readonly PageBlockChange[] => {
  const base = readPageDocumentTree(before);
  return diffTrees(base, readPageDocumentTree(after, base));
};

const detach = (tree: Tree, blockId: string): void => {
  const block = tree.get(blockId);
  const parent = block === undefined ? undefined : tree.get(block.parentId);
  if (block === undefined || parent === undefined) return;
  tree.set(block.parentId, { ...parent, childIds: parent.childIds.filter((id) => id !== blockId) });
};

/** After the nearest block that precedes it in the proposal and is still there; first when there is none. */
const attach = (tree: Tree, proposed: Tree, blockId: string): boolean => {
  const wanted = proposed.get(blockId);
  const parent = wanted === undefined ? undefined : tree.get(wanted.parentId);
  if (wanted === undefined || parent === undefined) return false;
  const siblings = proposed.get(wanted.parentId)?.childIds ?? [];
  const earlier = siblings.slice(0, siblings.indexOf(blockId)).findLast((id) => parent.childIds.includes(id));
  const at = earlier === undefined ? 0 : parent.childIds.indexOf(earlier) + 1;
  tree.set(wanted.parentId, { ...parent, childIds: parent.childIds.toSpliced(at, 0, blockId) });
  const current = tree.get(blockId) ?? { ...wanted, childIds: [] };
  tree.set(blockId, { ...current, parentId: wanted.parentId });
  return true;
};

/** A block written, or brought in from elsewhere, since the proposal was written. */
const holdsSomethingElse = (current: Tree, base: Tree, blockId: string): boolean =>
  (current.get(blockId)?.childIds ?? []).some(
    (id) =>
      base.get(id)?.own !== current.get(id)?.own ||
      base.get(id)?.parentId !== current.get(id)?.parentId ||
      holdsSomethingElse(current, base, id),
  );

const removeBlock = (merged: Tree, base: Tree, current: Tree, { blockId }: PageBlockChange): boolean => {
  if (!current.has(blockId)) return true;
  if (current.get(blockId)?.own !== base.get(blockId)?.own || holdsSomethingElse(current, base, blockId)) return false;
  detach(merged, blockId);
  return true;
};

const addBlock = (merged: Tree, proposed: Tree, blockId: string): boolean => {
  if (merged.has(blockId)) return merged.get(blockId)?.own === proposed.get(blockId)?.own;
  if (!attach(merged, proposed, blockId)) return false;
  for (const childId of proposed.get(blockId)?.childIds ?? []) addBlock(merged, proposed, childId);
  return true;
};

const applyChange = (merged: Tree, base: Tree, proposed: Tree, change: PageBlockChange): boolean => {
  const { blockId, kind } = change;
  if (kind === 'added') return addBlock(merged, proposed, blockId);
  const now = merged.get(blockId);
  const wanted = proposed.get(blockId);
  const earlier = base.get(blockId);
  if (now === undefined || wanted === undefined || earlier === undefined) return false;
  if (now.own !== wanted.own && earlier.own !== wanted.own) {
    if (now.own !== earlier.own) return false;
    merged.set(blockId, { ...now, node: wanted.node, own: wanted.own });
  }
  const isMoved = kind === 'moved' || earlier.parentId !== wanted.parentId;
  if (!isMoved) return true;
  detach(merged, blockId);
  return attach(merged, proposed, blockId);
};

/** A list left with no items is no list, so it is not written. */
const writeNodes = (tree: Tree, blockIds: readonly string[]): PageDocumentNodeShape[] =>
  blockIds.flatMap((blockId) => {
    const block = tree.get(blockId);
    const isEmptied = blockId.startsWith(PAGE_DOCUMENT_UNNAMED_KEY_PREFIX) && block?.childIds.length === 0;
    if (block === undefined || isEmptied) return [];
    const inline = (block.node.content ?? []).filter((child) => !isPageDocumentBlock(child));
    const content = [...inline, ...writeNodes(tree, block.childIds)];
    return [block.node.content === undefined && content.length === 0 ? block.node : { ...block.node, content }];
  });

const forceChange = (merged: Tree, proposed: Tree, { blockId, kind }: PageBlockChange): void => {
  if (kind === 'removed') {
    detach(merged, blockId);
    return;
  }
  const now = merged.get(blockId);
  const wanted = proposed.get(blockId);
  if (wanted === undefined) return;
  if (now === undefined) {
    addBlock(merged, proposed, blockId);
    return;
  }
  merged.set(blockId, { ...now, node: wanted.node, own: wanted.own });
  if (kind !== 'moved' && now.parentId === wanted.parentId) return;
  detach(merged, blockId);
  attach(merged, proposed, blockId);
};

const writeDocument = (tree: Tree, current: PageContent): PageProposalMerge['content'] => ({
  ...current,
  content: writeNodes(tree, tree.get(ROOT)?.childIds ?? []),
});

/**
 * Writes a proposal again over the page as it is now: what the proposal changed stays as its author wrote it, even
 * where the page changed too, and everything else comes from the page. It is only ever a proposal to be answered.
 */
export const redoPageProposal = (
  base: PageContent,
  proposedContent: PageContent,
  currentContent: PageContent,
): PageProposalMerge['content'] => {
  const before = readPageDocumentTree(base);
  const proposed = readPageDocumentTree(proposedContent, before);
  const merged: Tree = new Map(readPageDocumentTree(currentContent, before));
  for (const change of diffTrees(before, proposed)) forceChange(merged, proposed, change);
  return writeDocument(merged, currentContent);
};

/**
 * Puts what a proposal changed, block by block, on the page as it is now. A block both changed differently is a
 * conflict and stays as the page has it.
 */
export const mergePageProposal = (
  base: PageContent,
  proposedContent: PageContent,
  currentContent: PageContent,
): PageProposalMerge => {
  const before = readPageDocumentTree(base);
  const proposed = readPageDocumentTree(proposedContent, before);
  const current = readPageDocumentTree(currentContent, before);
  const merged: Tree = new Map(current);
  const conflicts = diffTrees(before, proposed)
    .filter((change) =>
      change.kind === 'removed'
        ? !removeBlock(merged, before, current, change)
        : !applyChange(merged, before, proposed, change),
    )
    .map((change) => change.blockId);
  return { conflicts, content: writeDocument(merged, currentContent) };
};
