import { describe, expect, it, mock } from 'bun:test';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '../../../../../messages/en.json';

interface AgentRulesResult {
  readonly data: {
    readonly agentRules: null | string;
    readonly agentRulesScope: 'page' | 'section' | null;
  };
}

const setAgentRules = mock(
  async (_input: unknown): Promise<AgentRulesResult> => ({
    data: { agentRules: 'Cite sources.', agentRulesScope: 'section' },
  }),
);

mock.module('@/modules/pages/server/actions/pages.agent-rules.actions', () => ({
  setPageAgentRulesAction: setAgentRules,
}));

const { PagesAgentRulesPanel } = await import('@/modules/pages/components/pages.agent-rules.panel');

const renderPanel = (overrides: Partial<Parameters<typeof PagesAgentRulesPanel>[0]> = {}) =>
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <PagesAgentRulesPanel
        canEdit
        initialRules={null}
        initialScope={null}
        pageId="page-1"
        spaceId="space-1"
        {...overrides}
      />
    </NextIntlClientProvider>,
  );

describe('PagesAgentRulesPanel', () => {
  it('saves the rules and the scope chosen', async () => {
    setAgentRules.mockClear();
    renderPanel();

    fireEvent.click(screen.getByRole('button', { name: 'Agent rules' }));
    fireEvent.change(screen.getByLabelText('Rules for agents'), { target: { value: 'Cite sources.' } });
    fireEvent.change(screen.getByLabelText('Apply to'), { target: { value: 'page' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save rules' }));

    await waitFor(() =>
      expect(setAgentRules).toHaveBeenCalledWith({
        agentRules: 'Cite sources.',
        agentRulesScope: 'page',
        pageId: 'page-1',
        spaceId: 'space-1',
      }),
    );
  });

  it('clears the rules when the field is left empty', async () => {
    setAgentRules.mockClear();
    setAgentRules.mockImplementationOnce(async () => ({ data: { agentRules: null, agentRulesScope: null } }));
    renderPanel({ initialRules: 'Old rules', initialScope: 'section' });

    fireEvent.click(screen.getByRole('button', { name: 'Agent rules' }));
    fireEvent.change(screen.getByLabelText('Rules for agents'), { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save rules' }));

    await waitFor(() =>
      expect(setAgentRules).toHaveBeenCalledWith({
        agentRules: '   ',
        pageId: 'page-1',
        spaceId: 'space-1',
      }),
    );
    await waitFor(() => expect(screen.getByLabelText('Rules for agents')).toHaveProperty('value', ''));
  });

  it('offers only the page and its subpages, since the whole space is set elsewhere', () => {
    renderPanel();

    fireEvent.click(screen.getByRole('button', { name: 'Agent rules' }));

    expect(screen.queryByRole('option', { name: 'The whole space' })).toBeNull();
    expect(screen.getAllByRole('option')).toHaveLength(2);
  });

  it('takes the rules the server refreshed instead of keeping stale ones', () => {
    const { rerender } = renderPanel({ initialRules: 'Old rule.', initialScope: 'section' });
    fireEvent.click(screen.getByRole('button', { name: 'Agent rules' }));

    rerender(
      <NextIntlClientProvider locale="en" messages={en}>
        <PagesAgentRulesPanel canEdit initialRules="New rule." initialScope="page" pageId="page-1" spaceId="space-1" />
      </NextIntlClientProvider>,
    );

    expect(screen.getByLabelText('Rules for agents')).toHaveProperty('value', 'New rule.');
    expect(screen.getByLabelText('Apply to')).toHaveProperty('value', 'page');
  });

  it('shows the rules without a save button to a reader', () => {
    renderPanel({ canEdit: false, initialRules: 'Cite sources.', initialScope: 'section' });

    fireEvent.click(screen.getByRole('button', { name: 'Agent rules' }));

    expect(screen.getByLabelText('Rules for agents')).toHaveProperty('disabled', true);
    expect(screen.queryByRole('button', { name: 'Save rules' })).toBeNull();
  });
});
