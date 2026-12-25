import { afterEach, describe, expect, it, mock } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { toProposalWriting } from '@/modules/pages/proposals/lib/pages.proposals.lib';
import messages from '../../../../../messages/en.json';

const EditorStub = () => <div data-testid="proposal-editor" />;

mock.module('@/modules/pages/components/pages.prose-mirror.editor', () => ({ PagesProseMirrorEditor: EditorStub }));

const { PagesProposalComposer } = await import('@/modules/pages/proposals/components/pages.proposals.composer');

const page = { content: { content: [], schemaVersion: 1 as const, type: 'doc' as const }, title: 'Runbook' };
const onSave = mock();

const renderComposer = (): void => {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <PagesProposalComposer
        initial={toProposalWriting(null, page)}
        isPending={false}
        onSave={onSave}
        spaceId="space-a"
      />
    </NextIntlClientProvider>,
  );
};

describe('PagesProposalComposer', () => {
  afterEach(() => {
    cleanup();
    onSave.mockClear();
  });

  it('starts a new proposal from the page as it is', () => {
    renderComposer();

    expect(screen.getByLabelText<HTMLInputElement>('Proposed title').value).toBe('Runbook');
    expect(screen.queryByTestId('proposal-editor')).not.toBeNull();
  });

  it('keeps a draft without sending it', () => {
    renderComposer();
    fireEvent.change(screen.getByLabelText('Why this change'), { target: { value: 'The steps changed' } });

    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ reason: 'The steps changed' }), false);
  });

  it('asks to send when that is what was chosen', () => {
    renderComposer();

    fireEvent.click(screen.getByRole('button', { name: 'Send for review' }));

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ title: 'Runbook', trashes: false }), true);
  });

  it('hides the text of a page proposed for the trash', () => {
    renderComposer();

    fireEvent.click(screen.getByLabelText('Send the page to the trash'));

    expect(screen.queryByTestId('proposal-editor')).toBeNull();
  });
});
