import { describe, expect, it, mock } from 'bun:test';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '../../../../../messages/en.json';

const save = mock(async (_input: unknown) => ({ data: { agentRules: 'Be brief.', guideIds: ['guide-1'] } }));

mock.module('@/modules/spaces/server/actions/spaces.agents.actions', () => ({
  saveSpaceAgentContextAction: save,
}));

const { SpacesAgentsForm } = await import('@/modules/spaces/components/spaces.agents.form');

const GUIDES = [{ id: 'guide-1', summary: 'How to write documents', title: 'Writing' }];

const renderForm = () =>
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <SpacesAgentsForm context={{ agentRules: null, guideIds: [] }} guides={GUIDES} spaceId="space-1" />
    </NextIntlClientProvider>,
  );

describe('SpacesAgentsForm', () => {
  it('saves the rules and the chosen guides of the whole space', async () => {
    renderForm();

    fireEvent.change(screen.getByLabelText('Rules for the whole space'), { target: { value: 'Be brief.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add a guide' }));
    fireEvent.click(await screen.findByRole('option', { name: /Writing/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Save for agents' }));

    await waitFor(() =>
      expect(save).toHaveBeenCalledWith({ agentRules: 'Be brief.', guideIds: ['guide-1'], spaceId: 'space-1' }),
    );
  });
});
