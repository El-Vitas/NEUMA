import { afterEach, describe, expect, it, mock } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ProposalSurroundings } from '@/modules/pages/proposals/types/pages.proposals.types';
import messages from '../../../../../messages/en.json';

const EditorStub = ({ embeddedCollections, pages, personOptions, syncedSources }: Partial<ProposalSurroundings>) => (
  <div data-testid="proposal-editor">
    {[
      ...Object.keys(embeddedCollections ?? {}),
      ...(pages ?? []).map((page) => page.title),
      ...(personOptions ?? []).map((person) => person.name),
      ...(syncedSources ?? []).map((source) => source.id),
    ].join(' ')}
  </div>
);
const save = mock();
const SURROUNDINGS: ProposalSurroundings = {
  embeddedCollections: { 'collection-page': null },
  pages: [{ icon: null, id: 'linked', lifecycle: 'ACTIVE', spaceId: 'space', title: 'Onboarding' }],
  personOptions: [{ email: 'ana@example.com', id: 'person', name: 'Ana' }],
  syncedSources: [{ content: { content: [], schemaVersion: 1, type: 'doc' }, id: 'source-page' }],
};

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
        surroundings={SURROUNDINGS}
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

  it('writes a proposal with everything the page draws from', () => {
    startWriting();

    expect(screen.getByTestId('proposal-editor').textContent).toBe('collection-page Onboarding Ana source-page');
  });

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
