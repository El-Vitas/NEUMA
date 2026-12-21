import { describe, expect, it, mock } from 'bun:test';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '../../../../../../messages/en.json';

interface SymbolIconInput {
  readonly color: string;
  readonly name: string;
  readonly pageId?: string;
  readonly spaceId: string;
}

const pageSymbolChanges: SymbolIconInput[] = [];
const spaceSymbolChanges: SymbolIconInput[] = [];

mock.module('@/modules/pages/appearance/server/actions/pages.icon.actions', () => ({
  removePageIconAction: async () => ({ data: undefined }),
  setPageIconEmojiAction: async () => ({ data: undefined }),
  setPageIconSymbolAction: async (input: SymbolIconInput) => {
    pageSymbolChanges.push(input);
    return { data: { ok: true } };
  },
  uploadPageIconImageAction: async () => ({ data: undefined }),
}));

mock.module('@/modules/spaces/server/actions/spaces.icon.actions', () => ({
  removeSpaceIconAction: async () => ({ data: undefined }),
  setSpaceIconEmojiAction: async () => ({ data: undefined }),
  setSpaceIconSymbolAction: async (input: SymbolIconInput) => {
    spaceSymbolChanges.push(input);
    return { data: { ok: true } };
  },
}));

const { SidebarPageIconDialog } = await import('@/shared/components/portal/sidebar/sidebar-page-icon-dialog');
const { SidebarSpaceIconDialog } = await import('@/shared/components/portal/sidebar/sidebar-space-icon-dialog');

const chooseBlue = (): void => {
  fireEvent.click(screen.getByRole('button', { name: 'Choose a colour' }));
  fireEvent.click(screen.getByRole('button', { name: 'Blue' }));
};

describe('sidebar icon dialogs', () => {
  it('recolors the current page symbol without closing the dialog', async () => {
    pageSymbolChanges.length = 0;
    const onChanged = mock(() => undefined);
    const onClose = mock(() => undefined);
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <SidebarPageIconDialog
          onChanged={onChanged}
          onClose={onClose}
          page={{
            icon: { color: 'default', kind: 'symbol', name: 'rocket' },
            id: 'page-1',
            title: 'Handbook',
          }}
          spaceId="space-1"
        />
      </NextIntlClientProvider>,
    );

    chooseBlue();

    await waitFor(() => expect(pageSymbolChanges).toHaveLength(1));
    expect(pageSymbolChanges[0]).toEqual({
      color: 'blue',
      name: 'rocket',
      pageId: 'page-1',
      spaceId: 'space-1',
    });
    expect(onChanged).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeDefined();
  });

  it('recolors the current space symbol without closing the dialog', async () => {
    spaceSymbolChanges.length = 0;
    const onChanged = mock(() => undefined);
    const onClose = mock(() => undefined);
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <SidebarSpaceIconDialog
          onChanged={onChanged}
          onClose={onClose}
          space={{
            icon: { color: 'default', kind: 'symbol', name: 'folder' },
            id: 'space-1',
            name: 'Engineering',
          }}
        />
      </NextIntlClientProvider>,
    );

    chooseBlue();

    await waitFor(() => expect(spaceSymbolChanges).toHaveLength(1));
    expect(spaceSymbolChanges[0]).toEqual({
      color: 'blue',
      name: 'folder',
      spaceId: 'space-1',
    });
    expect(onChanged).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeDefined();
  });
});
