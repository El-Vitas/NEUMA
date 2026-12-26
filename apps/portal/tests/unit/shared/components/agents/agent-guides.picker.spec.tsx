import { describe, expect, it } from 'bun:test';
import { AGENT_GUIDE_ATTACHMENT_MAX } from '@neuma/shared';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { useState } from 'react';
import { AgentGuidesPicker } from '@/shared/components/agents/agent-guides.picker';
import en from '../../../../../messages/en.json';

const buildGuides = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `guide-${index + 1}`,
    summary: `Summary ${index + 1}`,
    title: `Guide ${index + 1}`,
  }));

const GUIDES = buildGuides(AGENT_GUIDE_ATTACHMENT_MAX + 2);

interface IHostProps {
  readonly initialIds: readonly string[];
  readonly options?: typeof GUIDES;
}

const Host = ({ initialIds, options = GUIDES }: IHostProps) => {
  const [guideIds, setGuideIds] = useState(initialIds);
  return (
    <NextIntlClientProvider locale="en" messages={en}>
      <AgentGuidesPicker
        guideIds={guideIds}
        onToggle={(guideId, isChosen) =>
          setGuideIds((current) => (isChosen ? [...current, guideId] : current.filter((id) => id !== guideId)))
        }
        options={options}
      />
    </NextIntlClientProvider>
  );
};

const addButton = () => screen.getByRole('button', { name: 'Add a guide' });
const listChosen = () => screen.queryAllByRole('listitem').map((item) => item.querySelector('p')?.textContent);

describe('AgentGuidesPicker', () => {
  it('shows only the chosen guides until one is being added', () => {
    render(<Host initialIds={['guide-2']} />);

    expect(listChosen()).toEqual(['Guide 2']);
    expect(screen.queryByText('Guide 1')).toBeNull();
    expect(screen.getByText('1 of 8 chosen')).toBeTruthy();
  });

  it('finds a guide by its summary and adds it, never offering a chosen one', async () => {
    render(<Host initialIds={['guide-2']} />);
    fireEvent.click(addButton());

    const search = await screen.findByRole('combobox');
    expect(screen.queryByRole('option', { name: /Guide 2/ })).toBeNull();
    fireEvent.change(search, { target: { value: 'summary 5' } });
    expect(screen.getAllByRole('option')).toHaveLength(1);
    fireEvent.click(screen.getByRole('option', { name: /Guide 5/ }));

    await waitFor(() => expect(screen.getByText('2 of 8 chosen')).toBeTruthy());
    expect(screen.queryByRole('option', { name: /Guide 5/ })).toBeNull();
  });

  it('removes a guide and keeps the focus on the count', () => {
    render(<Host initialIds={['guide-1', 'guide-2']} />);

    fireEvent.click(screen.getByRole('button', { name: 'Remove Guide 1' }));

    expect(listChosen()).toEqual(['Guide 2']);
    expect(document.activeElement).toBe(screen.getByText('1 of 8 chosen'));
  });

  it('keeps the add button above the list, so a growing list never pushes the search off the screen', () => {
    render(<Host initialIds={['guide-1']} />);

    const position = addButton().compareDocumentPosition(screen.getByRole('list'));

    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('names the search box after what it searches', async () => {
    render(<Host initialIds={[]} />);
    fireEvent.click(addButton());

    expect(await screen.findByRole('combobox', { name: 'Search by name or summary' })).toBeTruthy();
  });

  it('moves the focus to the count after adding the last guide that fits', async () => {
    render(<Host initialIds={buildGuides(AGENT_GUIDE_ATTACHMENT_MAX - 1).map((guide) => guide.id)} />);
    fireEvent.click(addButton());

    fireEvent.click(await screen.findByRole('option', { name: /Guide 8/ }));

    await waitFor(() => expect(document.activeElement).toBe(screen.getByText('8 of 8 chosen')));
  });

  it('says why nothing else can be added at the limit, until one is removed', () => {
    render(<Host initialIds={buildGuides(AGENT_GUIDE_ATTACHMENT_MAX).map((guide) => guide.id)} />);

    expect(addButton().hasAttribute('disabled')).toBe(true);
    expect(screen.getByText('You reached the limit of 8. Remove one to add another.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Remove Guide 1' }));

    expect(addButton().hasAttribute('disabled')).toBe(false);
  });

  it('counts a chosen guide that is no longer available and lets it be removed', () => {
    const available = buildGuides(AGENT_GUIDE_ATTACHMENT_MAX - 1).map((guide) => guide.id);
    render(<Host initialIds={['deleted', ...available]} />);

    expect(listChosen()[0]).toBe('Unavailable guide');
    expect(screen.getByText('8 of 8 chosen')).toBeTruthy();
    expect(addButton().hasAttribute('disabled')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Remove Unavailable guide' }));

    expect(listChosen()).not.toContain('Unavailable guide');
    expect(addButton().hasAttribute('disabled')).toBe(false);
  });

  it('still shows what is chosen when no guide is left to offer', () => {
    render(<Host initialIds={['deleted']} options={[]} />);

    expect(listChosen()).toEqual(['Unavailable guide']);
    expect(screen.queryByRole('button', { name: 'Add a guide' })).toBeNull();
  });
});
