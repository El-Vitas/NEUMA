import type { PageContent } from '../schemas/page-content.schema.js';
import { isPageDocumentNode, readPageDocumentBlockId } from './page-document.node.lib.js';
import type {
  PageBlockChange,
  PageDocumentNodeShape,
  PageProposalMerge,
  PageTreeBlock,
} from './page-document.types.js';

type Node = PageDocumentNodeShape;
type Tree = Map<string, PageTreeBlock>;

/** The blocks of a document are the nodes with an id; this is the key of the document itself. */
const ROOT = '';

const isBlock = (value: unknown): value is Node => isPageDocumentNode(value) && readPageDocumentBlockId(value) !== null;

const idOf = (node: Node): string => readPageDocumentBlockId(node) ?? ROOT;

/** What a block says by itself: everything but the blocks it holds. */
const readOwnText = (node: Node): string =>
  JSON.stringify([node.type, node.attrs, node.marks, node.text, (node.content ?? []).filter((c) => !isBlock(c))]);

const addToTree = (tree: Tree, node: Node, parentId: string): void => {
  const children = (node.content ?? []).filter(isBlock);
  tree.set(idOf(node), { childIds: children.map(idOf), node, own: readOwnText(node), parentId });
  for (const child of children) addToTree(tree, child, idOf(node));
};

const readTree = (content: PageContent): Tree => {
  const tree: Tree = new Map();
  const top = content.content.filter(isBlock);
  const root: Node = { content: top, type: 'doc' };
  tree.set(ROOT, { childIds: top.map(idOf), node: root, own: '', parentId: ROOT });
  for (const node of top) addToTree(tree, node, ROOT);
  return tree;
};

/** The longest run of blocks that kept their order; whatever is left out of it was moved. */
const listKeptOrder = (before: readonly string[], after: readonly string[]): ReadonlySet<string> => {
  let best: readonly string[][] = [];
  const positions = new Map(before.map((id, index) => [id, index]));
  for (const id of after) {
    const position = positions.get(id);
    if (position === undefined) continue;
    const length = best.filter((run) => (positions.get(run.at(-1) ?? '') ?? -1) < position).length;
    best = [...best.slice(0, length), [...(best[length - 1] ?? []), id], ...best.slice(length + 1)];
  }
  return new Set(best.at(-1) ?? []);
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

export const diffPageDocument = (before: PageContent, after: PageContent): readonly PageBlockChange[] => {
  const base = readTree(before);
  const proposed = readTree(after);
  const moved = listMoved(base, proposed);
  const written = [...proposed].flatMap<PageBlockChange>(([blockId, block]) => {
    if (blockId === ROOT) return [];
    const earlier = base.get(blockId);
    if (earlier === undefined) {
      const isInsideAdded = block.parentId !== ROOT && !base.has(block.parentId);
      return isInsideAdded ? [] : [{ after: block.node, before: null, blockId, kind: 'added' }];
    }
    const kind = earlier.own !== block.own ? 'changed' : moved.has(blockId) ? 'moved' : null;
    return kind === null ? [] : [{ after: block.node, before: earlier.node, blockId, kind }];
  });
  const removed = [...base].flatMap<PageBlockChange>(([blockId, block]) => {
    const isWithin = block.parentId !== ROOT && !proposed.has(block.parentId);
    if (blockId === ROOT || proposed.has(blockId) || isWithin) return [];
    return [{ after: null, before: block.node, blockId, kind: 'removed' }];
  });
  return [...written, ...removed];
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

const holdsSomethingElse = (current: Tree, base: Tree, blockId: string): boolean =>
  (current.get(blockId)?.childIds ?? []).some(
    (id) => base.get(id)?.own !== current.get(id)?.own || holdsSomethingElse(current, base, id),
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

const writeNode = (tree: Tree, blockId: string): Node => {
  const block = tree.get(blockId);
  if (block === undefined) return { type: 'doc' };
  const inline = (block.node.content ?? []).filter((child) => !isBlock(child));
  const content = [...inline, ...block.childIds.map((id) => writeNode(tree, id))];
  return block.node.content === undefined && content.length === 0 ? block.node : { ...block.node, content };
};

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
  content: (tree.get(ROOT)?.childIds ?? []).map((id) => writeNode(tree, id)),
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
  const proposed = readTree(proposedContent);
  const merged: Tree = new Map(readTree(currentContent));
  for (const change of diffPageDocument(base, proposedContent)) forceChange(merged, proposed, change);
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
  const before = readTree(base);
  const proposed = readTree(proposedContent);
  const current = readTree(currentContent);
  const merged: Tree = new Map(current);
  const changes = diffPageDocument(base, proposedContent);
  const conflicts = changes
    .filter((change) =>
      change.kind === 'removed'
        ? !removeBlock(merged, before, current, change)
        : !applyChange(merged, before, proposed, change),
    )
    .map((change) => change.blockId);
  return { conflicts, content: writeDocument(merged, currentContent) };
};
