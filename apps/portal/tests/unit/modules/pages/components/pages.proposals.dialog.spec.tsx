import { afterEach, describe, expect, it, mock } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import messages from '../../../../../messages/en.json';

const EditorStub = () => <div data-testid="proposal-editor" />;
const save = mock();

mock.module('@/modules/pages/components/pages.prose-mirror.editor', () => ({ PagesProseMirrorEditor: EditorStub }));
mock.module('@/modules/pages/proposals/hooks/pages.proposals.hooks', () => ({
  usePageProposals: () => ({
    handlers: {},
    isPending: false,
    load: () => undefined,
    open: () => undefined,
    proposal: null,
    save,
    summaries: [],
  }),
}));

const { PagesProposalDialog } = await import('@/modules/pages/proposals/components/pages.proposals.dialog');

const startWriting = (): void => {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <PagesProposalDialog
        canEdit
        isAvailable
        isLocked={false}
        lifecycle="ACTIVE"
        pageId="page"
        readContent={() => ({ content: [], schemaVersion: 1, type: 'doc' })}
        spaceId="space"
        title="Runbook"
        vocabulary={{ names: { files: new Map(), people: new Map(), rows: new Map() }, properties: [] }}
      />
    </NextIntlClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Proposed changes' }));
  fireEvent.click(screen.getByRole('button', { name: 'Propose a change' }));
};

const goBack = (): void => {
  fireEvent.click(screen.getByRole('button', { name: 'All proposals' }));
};

const write = (): void => {
  fireEvent.change(screen.getByLabelText('Why this change'), { target: { value: 'The steps changed' } });
};

describe('PagesProposalDialog', () => {
  afterEach(cleanup);

  it('goes back at once when nothing was written', () => {
    startWriting();

    goBack();

    expect(screen.queryByLabelText('Why this change')).toBeNull();
  });

  it('asks before throwing away what was written', () => {
    startWriting();
    write();

    goBack();

    expect(screen.getByLabelText<HTMLInputElement>('Why this change').value).toBe('The steps changed');
    fireEvent.click(screen.getByRole('button', { name: 'Discard what I wrote' }));
    expect(screen.queryByLabelText('Why this change')).toBeNull();
  });

  it('keeps the writing when the dialog is dismissed by accident', () => {
    startWriting();
    write();

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    fireEvent.click(screen.getByRole('button', { name: 'Keep writing' }));
    expect(screen.getByLabelText<HTMLInputElement>('Why this change').value).toBe('The steps changed');
  });
});
