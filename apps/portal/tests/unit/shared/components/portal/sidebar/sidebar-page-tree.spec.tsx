import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { Toaster, toast } from 'sonner';
import type { TrashRestoreOutcome } from '@/modules/pages/trash/types/pages.trash.types';
import type { PageTreeEntry, PageTreeStore } from '@/modules/pages/tree/types/pages.tree.types';
import type { PortalSidebarPage } from '@/modules/portal/types/portal.types';
import en from '../../../../../../messages/en.json';
import { MockNavigationLink } from '../../../../../mocks/navigation.link.mock';

let pathname = '/spaces/engineering';

const refreshRouter = mock(() => undefined);
const restorePage = mock(
  async (): Promise<{ data: TrashRestoreOutcome }> => ({
    data: { parentTitle: null, restoredChildCount: 0, restoredToRoot: false, spaceName: null },
  }),
);
const movePage = mock(async () => ({ data: undefined }));
const batchTrashPages = mock(async () => ({ data: { failedIds: [], succeededIds: ['parent-page', 'sibling-page'] } }));
const batchMovePages = mock(async () => ({ data: { failedIds: [], succeededIds: ['parent-page'] } }));

mock.module('next/navigation', () => ({
  useRouter: () => ({ refresh: refreshRouter }),
}));
mock.module('@/i18n/navigation', () => ({
  Link: MockNavigationLink,
  usePathname: () => pathname,
  useRouter: () => ({ push: () => undefined, refresh: () => undefined }),
}));
/** Starting a page reaches a server action, which refuses to load outside a server. */
mock.module('@/shared/hooks/use.pages-start.hook', () => ({
  usePagesStart: () => ({ isStarting: false, startPage: () => undefined }),
}));

mock.module('@/modules/pages/server/actions/pages.actions', () => ({
  setPageLockAction: async () => ({ data: undefined }),
  duplicatePageAction: async () => ({ data: undefined }),
  movePageAction: movePage,
  renamePageAction: async () => ({ data: undefined }),
  reorderPageAction: async () => ({ data: undefined }),
  restorePageAction: restorePage,
}));
/** The export entry in the row menu reaches the server; the tree only needs it to exist. */
mock.module('@/modules/pages/export/server/actions/pages.export.actions', () => ({
  exportPagesAsMarkdownAction: async () => ({ data: '' }),
}));
/** Pulled in by the batch move dialog to list destinations. */
mock.module('@/modules/pages/navigation/hooks/use.pages.move.destinations', () => ({
  usePagesMoveDestinations: () => ({
    pages: [{ id: 'sibling-page', spaceId: 'engineering', title: 'Sibling page' }],
    spaces: [{ id: 'engineering', name: 'Engineering' }],
  }),
}));
/** Selection mode reaches these server actions, which refuse to load outside a server. */
mock.module('@/modules/portal/server/actions/portal.sidebar.selection.actions', () => ({
  batchMovePagesAction: batchMovePages,
  batchTrashPagesAction: batchTrashPages,
}));
/** The icon dialog imports these server actions, which refuse to load outside a server. */
mock.module('@/modules/pages/appearance/server/actions/pages.icon.actions', () => ({
  removePageIconAction: async () => ({ data: undefined }),
  setPageIconEmojiAction: async () => ({ data: undefined }),
  setPageIconSymbolAction: async () => ({ data: undefined }),
  uploadPageIconImageAction: async () => ({ data: undefined }),
}));
const TrashConfirmDialogStub = ({
  onClose,
  onTrashed,
  page,
}: {
  readonly onClose: () => void;
  readonly onTrashed?: () => void;
  readonly page: { readonly id: string; readonly title: string } | null;
  readonly spaceId: string;
}) =>
  page === null ? null : (
    <div>
      <p>{`Trash ${page.title}?`}</p>
      <button onClick={onTrashed} type="button">
        Confirm trash
      </button>
      <button onClick={onClose} type="button">
        Cancel
      </button>
    </div>
  );
const MenuContainerStub = ({ children }: { readonly children: ReactNode }) => <div>{children}</div>;
const MenuTriggerStub = ({ children }: { readonly children: ReactNode }) => <>{children}</>;
const MenuItemStub = ({
  asChild,
  children,
  onSelect,
}: {
  readonly asChild?: boolean;
  readonly children: ReactNode;
  readonly onSelect?: () => void;
}) =>
  asChild ? (
    children
  ) : (
    <button onClick={onSelect} type="button">
      {children}
    </button>
  );
mock.module('@/modules/pages/trash/components/pages.trash.confirm.dialog', () => ({
  PagesTrashConfirmDialog: TrashConfirmDialogStub,
}));
mock.module('@/shared/components/ui/dropdown-menu', () => ({
  DropdownMenu: MenuContainerStub,
  DropdownMenuContent: MenuContainerStub,
  DropdownMenuItem: MenuItemStub,
  DropdownMenuTrigger: MenuTriggerStub,
}));

const { SidebarPageTree } = await import('@/shared/components/portal/sidebar/sidebar-page-tree');
const { useSidebarPageSelection } = await import('@/shared/hooks/use.sidebar-page-selection.hook');
const { usePagesTreeSpace } = await import('@/modules/pages/tree/hooks/use.pages.tree');
const { PagesTreeStoreStub, buildSeededPageTreeStore } = await import(
  '../../../../modules/pages/stubs/pages.tree.stubs'
);

const spaceId = 'engineering';

const parentPage: PortalSidebarPage = {
  canEdit: true,
  id: 'parent-page',
  icon: null,
  lifecycle: 'ACTIVE',
  order: 0,
  parentId: null,
  title: 'Parent page',
};

const childPage: PortalSidebarPage = {
  canEdit: true,
  id: 'child-page',
  icon: null,
  lifecycle: 'ACTIVE',
  order: 0,
  parentId: 'parent-page',
  title: 'Child page',
};

const siblingPage: PortalSidebarPage = {
  canEdit: true,
  id: 'sibling-page',
  icon: null,
  lifecycle: 'ACTIVE',
  order: 1,
  parentId: null,
  title: 'Sibling page',
};

const trashedPage: PortalSidebarPage = {
  canEdit: true,
  id: 'trashed-page',
  icon: null,
  lifecycle: 'TRASHED',
  order: 2,
  parentId: null,
  title: 'Trashed page',
};

const TreeUnderTest = ({ role }: { readonly role: 'ADMIN' | 'CLIENT' }) => {
  const treeView = usePagesTreeSpace(spaceId);
  const selection = useSidebarPageSelection();
  return (
    <SidebarPageTree id="sidebar-page-tree" role={role} selection={selection} spaceId={spaceId} treeView={treeView} />
  );
};

/** The menu of the first page starts a selection that already holds that page. */
const startSelectionFromTheFirstPage = (): void => {
  const [firstPageEntry] = screen.getAllByRole('button', { name: 'Select' });
  if (firstPageEntry === undefined) throw new Error('no page offers to be selected');
  fireEvent.click(firstPageEntry);
};

const pageTreeEntry = (overrides: Partial<PageTreeEntry> & Pick<PageTreeEntry, 'id' | 'title'>): PageTreeEntry => ({
  canEdit: true,
  hasChildren: false,
  hasOwnPermissions: false,
  icon: null,
  isCollection: false,
  lifecycle: 'ACTIVE',
  order: 0,
  parentId: null,
  version: 1,
  ...overrides,
});

const renderSidebarPageTreeWithStore = (store: PageTreeStore, role: 'ADMIN' | 'CLIENT' = 'ADMIN') =>
  render(
    <>
      <Toaster />
      <NextIntlClientProvider locale="en" messages={en}>
        <PagesTreeStoreStub store={store}>
          <TreeUnderTest role={role} />
        </PagesTreeStoreStub>
      </NextIntlClientProvider>
    </>,
  );

const renderSidebarPageTree = (pages: readonly PortalSidebarPage[], role: 'ADMIN' | 'CLIENT' = 'ADMIN') =>
  renderSidebarPageTreeWithStore(buildSeededPageTreeStore(spaceId, pages), role);

const createDataTransferStub = () => ({
  dropEffect: '',
  effectAllowed: '',
  getData: () => '',
  setData: () => undefined,
});

const getDraggableRow = (linkName: string): HTMLElement => {
  const link = screen.getByRole('link', { name: linkName });
  const row = link.closest('[draggable]');
  if (row === null) throw new Error(`No draggable row found for "${linkName}"`);
  return row as HTMLElement;
};

describe('SidebarPageTree', () => {
  beforeEach(() => {
    pathname = '/spaces/engineering';
  });

  afterEach(() => {
    mock.clearAllMocks();
    toast.dismiss();
  });

  it('uses a locale-aware page link instead of client-only selection state', () => {
    renderSidebarPageTree([parentPage]);

    expect(screen.getByRole('link', { name: 'Parent page' }).getAttribute('href')).toBe(
      '/spaces/engineering/pages/parent-page',
    );
  });

  it('marks with a lock a page that has its own access settings, and no other', () => {
    renderSidebarPageTree([{ ...parentPage, hasOwnPermissions: true }, siblingPage]);

    expect(screen.getByRole('link', { name: /Parent page/ }).textContent).toContain(
      'This page has its own access settings',
    );
    expect(screen.getByRole('link', { name: 'Sibling page' }).textContent).not.toContain('own access settings');
  });

  it('does not show a page that was sent to the trash, since it is now reachable from /trash instead', () => {
    renderSidebarPageTree([parentPage, trashedPage]);

    expect(screen.queryByRole('link', { name: /Trashed page/ })).toBeNull();
  });

  it('shows the chevron of a page whose children are not loaded yet, and loads them when it opens', async () => {
    const store = buildSeededPageTreeStore(
      spaceId,
      [{ ...parentPage, hasChildren: true }],
      async (_space, requests) => [
        {
          entries: requests.map(() =>
            pageTreeEntry({ id: 'child-page', parentId: 'parent-page', title: 'Child page' }),
          ),
          total: 1,
        },
      ],
    );
    renderSidebarPageTreeWithStore(store);

    expect(screen.queryByRole('link', { name: 'Child page' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Expand Parent page' }));

    expect(await screen.findByRole('link', { name: 'Child page' })).toBeDefined();
  });

  it('lists the children of the page that is already open when the tree first draws', async () => {
    pathname = '/spaces/engineering/pages/parent-page';
    const store = buildSeededPageTreeStore(
      spaceId,
      [{ ...parentPage, hasChildren: true }],
      async (_space, requests) => [
        {
          entries: requests.map(() =>
            pageTreeEntry({ id: 'child-page', parentId: 'parent-page', title: 'Child page' }),
          ),
          total: 1,
        },
      ],
    );
    renderSidebarPageTreeWithStore(store);

    expect(await screen.findByRole('link', { name: 'Child page' })).toBeDefined();
  });

  it('offers to show more when the pages loaded are not all of them, and loads the next window', async () => {
    const store = buildSeededPageTreeStore(spaceId, [], async () => [
      { entries: [pageTreeEntry({ id: 'second-page', order: 1, title: 'Second page' })], total: 2 },
    ]);
    store.seedRoots(spaceId, { entries: [pageTreeEntry({ id: 'first-page', title: 'First page' })], total: 2 });
    renderSidebarPageTreeWithStore(store);

    fireEvent.click(screen.getByRole('button', { name: 'Show more' }));

    expect(await screen.findByRole('link', { name: 'Second page' })).toBeDefined();
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull();
    });
  });

  it('does not offer page actions to members who cannot edit content', () => {
    renderSidebarPageTree([parentPage], 'CLIENT');

    expect(screen.queryByRole('button', { name: 'Actions for Parent page' })).toBeNull();
  });

  it('offers no actions on a page the member may only read, whatever their role in the workspace', () => {
    renderSidebarPageTree([{ ...parentPage, canEdit: false }, siblingPage]);

    expect(screen.queryByRole('button', { name: 'Actions for Parent page' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Actions for Sibling page' })).toBeDefined();
  });

  it('expands the ancestor path when the current route selects a nested page', () => {
    pathname = '/spaces/engineering/pages/child-page';
    renderSidebarPageTree([parentPage, childPage]);

    expect(screen.getByRole('button', { name: 'Collapse Parent page' }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('link', { name: 'Child page' }).getAttribute('aria-current')).toBe('page');
  });

  it('moves page-link focus with tree navigation keys without entering page actions', () => {
    renderSidebarPageTree([parentPage, childPage, siblingPage]);

    const parentLink = screen.getByRole('link', { name: 'Parent page' });
    const siblingLink = screen.getByRole('link', { name: 'Sibling page' });
    parentLink.focus();

    fireEvent.keyDown(parentLink, { key: 'ArrowRight' });
    expect(screen.getByRole('button', { name: 'Collapse Parent page' }).getAttribute('aria-expanded')).toBe('true');

    fireEvent.keyDown(parentLink, { key: 'ArrowRight' });
    const childLink = screen.getByRole('link', { name: 'Child page' });
    expect(document.activeElement).toBe(childLink);

    fireEvent.keyDown(childLink, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(parentLink);

    fireEvent.keyDown(parentLink, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(childLink);

    fireEvent.keyDown(childLink, { key: 'End' });
    expect(document.activeElement).toBe(siblingLink);

    fireEvent.keyDown(siblingLink, { key: 'Home' });
    expect(document.activeElement).toBe(parentLink);
  });

  it('asks for confirmation before trashing a page, instead of trashing right away', async () => {
    renderSidebarPageTree([parentPage]);

    fireEvent.click(screen.getByRole('button', { name: 'Move Parent page to the trash' }));

    expect(await screen.findByText('Trash Parent page?')).toBeDefined();
    expect(refreshRouter).not.toHaveBeenCalled();
  });

  it('closes the confirmation dialog without trashing when cancelled', async () => {
    renderSidebarPageTree([parentPage]);

    fireEvent.click(screen.getByRole('button', { name: 'Move Parent page to the trash' }));
    expect(await screen.findByText('Trash Parent page?')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await waitFor(() => {
      expect(screen.queryByText('Trash Parent page?')).toBeNull();
    });
    expect(refreshRouter).not.toHaveBeenCalled();
  });

  it('offers undo once the dialog confirms the page was trashed, and restores the same page', async () => {
    renderSidebarPageTree([parentPage]);

    fireEvent.click(screen.getByRole('button', { name: 'Move Parent page to the trash' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm trash' }));

    const undoButton = await screen.findByRole('button', { name: 'Undo' });
    fireEvent.click(undoButton);

    await waitFor(() => {
      expect(restorePage).toHaveBeenCalledWith({ pageId: 'parent-page', spaceId });
      expect(refreshRouter).toHaveBeenCalledTimes(2);
    });
  });

  it('names where the page landed once undo restores it, instead of a generic notice', async () => {
    restorePage.mockImplementationOnce(async () => ({
      data: { parentTitle: 'Sibling page', restoredChildCount: 0, restoredToRoot: false, spaceName: null },
    }));
    renderSidebarPageTree([parentPage]);

    fireEvent.click(screen.getByRole('button', { name: 'Move Parent page to the trash' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm trash' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Undo' }));

    expect(await screen.findByText('"Parent page" went back under "Sibling page".')).toBeDefined();
  });

  it('announces the page being dragged as soon as the drag starts', () => {
    renderSidebarPageTree([parentPage, siblingPage]);

    fireEvent.dragStart(getDraggableRow('Sibling page'), { dataTransfer: createDataTransferStub() });

    expect(screen.getByText('Moving Sibling page')).toBeDefined();
  });

  it('nests a dragged page inside the page it is dropped on, and reports the move', async () => {
    renderSidebarPageTree([parentPage, siblingPage]);

    const draggedRow = getDraggableRow('Sibling page');
    const targetRow = getDraggableRow('Parent page');

    fireEvent.dragStart(draggedRow, { dataTransfer: createDataTransferStub() });
    fireEvent.dragOver(targetRow, { dataTransfer: createDataTransferStub() });
    expect(screen.getByText('Will drop inside Parent page')).toBeDefined();

    fireEvent.drop(targetRow, { dataTransfer: createDataTransferStub() });

    await waitFor(() => {
      expect(movePage).toHaveBeenCalledWith({ pageId: 'sibling-page', parentId: 'parent-page', spaceId });
      expect(refreshRouter).toHaveBeenCalled();
    });
  });

  it('refuses to drop a page inside its own descendant', async () => {
    pathname = '/spaces/engineering/pages/child-page';
    renderSidebarPageTree([parentPage, childPage]);

    const draggedRow = getDraggableRow('Parent page');
    const targetRow = getDraggableRow('Child page');

    fireEvent.dragStart(draggedRow, { dataTransfer: createDataTransferStub() });
    fireEvent.dragOver(targetRow, { dataTransfer: createDataTransferStub() });
    expect(screen.getByText("Can't drop here")).toBeDefined();

    fireEvent.drop(targetRow, { dataTransfer: createDataTransferStub() });

    expect(movePage).not.toHaveBeenCalled();
  });

  it('offers a space-root drop zone while dragging, and reports it does not promise a sibling position', async () => {
    pathname = '/spaces/engineering/pages/child-page';
    renderSidebarPageTree([parentPage, childPage]);

    expect(screen.queryByText('Space root')).toBeNull();

    fireEvent.dragStart(getDraggableRow('Child page'), { dataTransfer: createDataTransferStub() });
    const rootZone = screen.getByText('Space root');

    fireEvent.dragOver(rootZone, { dataTransfer: createDataTransferStub() });
    expect(screen.getByText('Will drop inside Space root')).toBeDefined();

    fireEvent.drop(rootZone, { dataTransfer: createDataTransferStub() });

    await waitFor(() => {
      expect(movePage).toHaveBeenCalledWith({ pageId: 'child-page', parentId: null, spaceId });
    });
  });

  it('does not offer a "drop before" or "drop after" a sibling, since the backend cannot keep that placement', () => {
    renderSidebarPageTree([parentPage, siblingPage]);

    fireEvent.dragStart(getDraggableRow('Sibling page'), { dataTransfer: createDataTransferStub() });
    fireEvent.dragOver(getDraggableRow('Parent page'), { dataTransfer: createDataTransferStub() });

    expect(screen.queryByText(/Will drop before/)).toBeNull();
    expect(screen.queryByText(/Will drop after/)).toBeNull();
  });

  it('nests a page under its previous sibling with the keyboard, without a mouse', async () => {
    renderSidebarPageTree([parentPage, siblingPage]);

    fireEvent.keyDown(screen.getByRole('link', { name: 'Sibling page' }), { altKey: true, key: 'ArrowRight' });

    await waitFor(() => {
      expect(movePage).toHaveBeenCalledWith({ pageId: 'sibling-page', parentId: 'parent-page', spaceId });
    });
  });

  it('climbs a nested page out to its parent level with the keyboard', async () => {
    pathname = '/spaces/engineering/pages/child-page';
    renderSidebarPageTree([parentPage, childPage]);

    fireEvent.keyDown(screen.getByRole('link', { name: 'Child page' }), { altKey: true, key: 'ArrowLeft' });

    await waitFor(() => {
      expect(movePage).toHaveBeenCalledWith({ pageId: 'child-page', parentId: null, spaceId });
    });
  });

  describe('selecting several pages at once', () => {
    it('offers no way to select a page until selection mode is entered on purpose', () => {
      renderSidebarPageTree([parentPage, siblingPage]);

      expect(screen.queryByRole('checkbox')).toBeNull();
      expect(screen.queryByRole('button', { name: 'Select pages' })).toBeNull();
    });

    it('starts with the page whose menu was used, and counts pages as they are picked', () => {
      renderSidebarPageTree([parentPage, siblingPage]);

      startSelectionFromTheFirstPage();
      expect(screen.getAllByText('One page selected').length).toBeGreaterThan(0);

      fireEvent.click(screen.getByRole('checkbox', { name: 'Select "Sibling page"' }));
      expect(screen.getAllByText('2 pages selected').length).toBeGreaterThan(0);

      fireEvent.click(screen.getByRole('checkbox', { name: 'Clear the selection of "Parent page"' }));
      expect(screen.getAllByText('One page selected').length).toBeGreaterThan(0);
    });

    it('drops the selection without acting on it when cancelled', () => {
      renderSidebarPageTree([parentPage, siblingPage]);

      startSelectionFromTheFirstPage();
      fireEvent.click(screen.getByRole('button', { name: 'Cancel selection' }));

      expect(screen.queryByRole('checkbox')).toBeNull();
      expect(batchTrashPages).not.toHaveBeenCalled();
      expect(batchMovePages).not.toHaveBeenCalled();
    });

    it('sends every selected page to the trash together, and reports how many went through', async () => {
      renderSidebarPageTree([parentPage, siblingPage]);

      startSelectionFromTheFirstPage();
      fireEvent.click(screen.getByRole('checkbox', { name: 'Select "Sibling page"' }));
      fireEvent.click(screen.getByRole('button', { name: 'Move to trash' }));

      expect(await screen.findByText('Move 2 pages to the trash')).toBeDefined();
      fireEvent.click(screen.getByRole('button', { name: 'Move to trash' }));

      await waitFor(() => {
        expect(batchTrashPages).toHaveBeenCalledWith({
          pageIds: expect.arrayContaining(['parent-page', 'sibling-page']),
          spaceId,
        });
      });
      expect(await screen.findByText('2 pages were moved to the trash')).toBeDefined();
      expect(screen.queryByRole('checkbox')).toBeNull();
    });

    it('moves every selected page to the chosen destination at once', async () => {
      renderSidebarPageTree([parentPage, siblingPage]);

      startSelectionFromTheFirstPage();
      fireEvent.click(screen.getByRole('button', { name: 'Move' }));

      fireEvent.click(await screen.findByRole('option', { name: 'Sibling page' }));

      await waitFor(() => {
        expect(batchMovePages).toHaveBeenCalledWith({
          pageIds: ['parent-page'],
          parentId: 'sibling-page',
          spaceId,
          targetSpaceId: undefined,
        });
      });
      expect(await screen.findByText('One page was moved')).toBeDefined();
    });
  });
});
