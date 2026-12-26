import type { PageContent } from '../schemas/page-content.schema.js';
import { PAGE_DOCUMENT_ROOT_KEY, PAGE_DOCUMENT_UNNAMED_KEY_PREFIX } from './page-document.constants.js';
import {
  isPageDocumentNode,
  readPageDocumentBlockId,
  readPageDocumentNodeStructure,
} from './page-document.node.lib.js';
import type { PageDocumentNodeShape, PageDocumentTree } from './page-document.types.js';

type Node = PageDocumentNodeShape;

/** Text and what sits in a line of it belong to their block; every other node is a block of its own. */
export const isPageDocumentBlock = (value: unknown): value is Node =>
  isPageDocumentNode(value) && readPageDocumentNodeStructure(value.type)?.group !== 'inline';

const listBlocks = (node: Node): readonly Node[] => (node.content ?? []).filter(isPageDocumentBlock);

/** What a block says by itself: everything but the blocks it holds. */
const readOwnText = (node: Node): string =>
  JSON.stringify([
    node.type,
    node.attrs,
    node.marks,
    node.text,
    (node.content ?? []).filter((c) => !isPageDocumentBlock(c)),
  ]);

const isUnnamedKey = (key: string): boolean => key.startsWith(PAGE_DOCUMENT_UNNAMED_KEY_PREFIX);

/** The key a block has in the other document, found through the blocks it holds. */
const findAnchorKey = (node: Node, anchor: PageDocumentTree, taken: PageDocumentTree): string | undefined => {
  const hasId = readPageDocumentBlockId(node) !== null;
  return listBlocks(node)
    .map((child) => anchor.get(readPageDocumentBlockId(child) ?? PAGE_DOCUMENT_ROOT_KEY)?.parentId)
    .find(
      (key) =>
        key !== undefined &&
        key !== PAGE_DOCUMENT_ROOT_KEY &&
        (!hasId || isUnnamedKey(key)) &&
        anchor.get(key)?.node.type === node.type &&
        !taken.has(key),
    );
};

/** A list has no id, so it is known by the blocks it holds, and keeps that name from one document to another. */
const claimKey = (node: Node, anchor: PageDocumentTree, taken: PageDocumentTree): string => {
  const id = readPageDocumentBlockId(node);
  if (id !== null && anchor.has(id)) return id;
  const known = findAnchorKey(node, anchor, taken) ?? id;
  if (known !== null) return known;
  const first = listBlocks(node)
    .map(readPageDocumentBlockId)
    .find((child) => child !== null);
  const name = first ?? [node.type, String(taken.size)].join(':');
  return `${PAGE_DOCUMENT_UNNAMED_KEY_PREFIX}${name}`;
};

const addToTree = (tree: PageDocumentTree, anchor: PageDocumentTree, node: Node, parentId: string): string => {
  const key = claimKey(node, anchor, tree);
  const block = { childIds: [], node, own: readOwnText(node), parentId };
  tree.set(key, block);
  const childIds = listBlocks(node).map((child) => addToTree(tree, anchor, child, key));
  tree.set(key, { ...block, childIds });
  return key;
};

/** The blocks of a document by key, in reading order. `anchor` is the document its unnamed blocks take names from. */
export const readPageDocumentTree = (content: PageContent, anchor: PageDocumentTree = new Map()): PageDocumentTree => {
  const tree: PageDocumentTree = new Map();
  const root = { content: content.content.filter(isPageDocumentBlock), type: 'doc' };
  const block = { childIds: [], node: root, own: '', parentId: PAGE_DOCUMENT_ROOT_KEY };
  tree.set(PAGE_DOCUMENT_ROOT_KEY, block);
  const childIds = root.content.map((node) => addToTree(tree, anchor, node, PAGE_DOCUMENT_ROOT_KEY));
  tree.set(PAGE_DOCUMENT_ROOT_KEY, { ...block, childIds });
  return tree;
};
