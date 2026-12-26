import { describe, expect, it, mock } from 'bun:test';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import en from '../../../../../messages/en.json';

const setGuide = mock(async (_input: unknown) => ({ data: { agentGuideSummary: 'How to write' } }));
const setGuides = mock(async (_input: unknown) => ({ data: { agentGuideIds: ['guide-1'] } }));
const listGuides = mock(async (_input: unknown) => ({
  data: [
    { id: 'guide-1', summary: 'How to write documents', title: 'Writing' },
    { id: 'page-1', summary: 'Itself', title: 'This page' },
  ],
}));

mock.module('@/modules/pages/server/actions/pages.agent-guides.actions', () => ({
  listAgentGuidesAction: listGuides,
  setPageAgentGuideAction: setGuide,
  setPageAgentGuidesAction: setGuides,
}));

const { PagesAgentGuidePanel } = await import('@/modules/pages/components/pages.agent-guide.panel');
const { PagesAgentGuidesPanel } = await import('@/modules/pages/components/pages.agent-guides.panel');

const open = (panel: ReactNode, name: string) => {
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      {panel}
    </NextIntlClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name }));
};

describe('PagesAgentGuidePanel', () => {
  it('turns the page into a guide with the summary written, without offering to attach any', async () => {
    open(<PagesAgentGuidePanel canManage pageId="page-1" spaceId="space-1" />, 'Use as a guide');

    fireEvent.change(screen.getByLabelText('What this guide is for'), { target: { value: 'How to write' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save guide' }));

    expect(screen.queryByRole('button', { name: 'Save guides' })).toBeNull();
    await waitFor(() =>
      expect(setGuide).toHaveBeenCalledWith({ pageId: 'page-1', spaceId: 'space-1', summary: 'How to write' }),
    );
  });
});

describe('PagesAgentGuidesPanel', () => {
  it('offers nothing to save while the guides are not known, so none is removed by accident', async () => {
    listGuides.mockImplementationOnce(async () => ({ serverError: 'Unavailable' }) as never);
    open(
      <PagesAgentGuidesPanel canManage initialGuideIds={['guide-1']} pageId="page-1" spaceId="space-1" />,
      'Apply guides',
    );

    await waitFor(() => expect(listGuides).toHaveBeenCalled());

    expect(screen.queryByRole('button', { name: 'Save guides' })).toBeNull();
    expect(screen.queryByText(en.pages.agentGuides.empty)).toBeNull();
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe(en.pages.agentGuides.error));
  });

  // It opens halfway down the window: a cap of the whole window left its save button out of reach.
  it('never grows past the room under its button, so saving stays within reach', async () => {
    open(<PagesAgentGuidesPanel canManage pageId="page-1" spaceId="space-1" />, 'Apply guides');

    const panel = (await screen.findByRole('button', { name: 'Save guides' })).closest('[data-slot="popover-content"]');

    expect(panel?.classList.contains('max-h-(--radix-popover-content-available-height)')).toBe(true);
  });

  it('attaches the chosen guides, never offering the page itself nor the guide summary', async () => {
    open(<PagesAgentGuidesPanel canManage pageId="page-1" spaceId="space-1" />, 'Apply guides');

    fireEvent.click(await screen.findByRole('button', { name: 'Add a guide' }));
    const writing = await screen.findByRole('option', { name: /Writing/ });
    expect(screen.queryByRole('option', { name: /Itself/ })).toBeNull();
    fireEvent.click(writing);
    fireEvent.click(screen.getByRole('button', { name: 'Save guides' }));

    expect(screen.queryByLabelText('What this guide is for')).toBeNull();
    await waitFor(() =>
      expect(setGuides).toHaveBeenCalledWith({
        guideIds: ['guide-1'],
        pageId: 'page-1',
        scope: 'section',
        spaceId: 'space-1',
      }),
    );
  });
});
