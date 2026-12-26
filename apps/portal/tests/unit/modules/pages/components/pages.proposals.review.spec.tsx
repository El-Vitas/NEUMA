import { describe, expect, it, mock } from 'bun:test';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { PagesProposalReview } from '@/modules/pages/proposals/components/pages.proposals.review';
import type { PageProposalView, ProposalHandlers } from '@/modules/pages/proposals/types/pages.proposals.types';
import en from '../../../../../messages/en.json';

const paragraph = (text: string) => ({ content: [{ text, type: 'text' }], type: 'paragraph' });

const PROPOSAL: PageProposalView = {
  answers: [],
  authorId: 'luis',
  authorName: 'Luis',
  canApply: false,
  canDecide: true,
  canEdit: false,
  changes: [{ after: paragraph('Two days'), before: paragraph('Five days'), blockId: 'one', kind: 'changed' }],
  comments: [],
  conflicts: [],
  draft: null,
  createdAt: '2026-12-24T10:00:00.000Z',
  id: 'proposal',
  isByAgent: false,
  label: 'Shorter wait',
  reason: 'Customers asked',
  revision: 1,
  sentAt: '2026-12-24T10:05:00.000Z',
  status: 'OPEN',
  title: null,
  trashes: false,
  values: [],
  waitingFor: [{ name: 'Ana', userId: 'ana' }],
};

const renderReview = (proposal: PageProposalView) => {
  const handlers: ProposalHandlers = {
    apply: mock(() => undefined),
    decide: mock(() => undefined),
    discard: mock(() => undefined),
    rebase: mock(() => undefined),
    remark: mock(() => undefined),
    send: mock(() => undefined),
  };
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <PagesProposalReview handlers={handlers} isPending={false} proposal={proposal} vocabulary={VOCABULARY} />
    </NextIntlClientProvider>,
  );
  return handlers;
};

const VOCABULARY = {
  names: { files: new Map(), people: new Map([['ana', 'Ana Rojas']]), rows: new Map() },
  properties: [
    {
      config: {
        allowsMultiple: true,
        currency: null,
        decimals: null,
        mirrorPropertyKey: null,
        numberFormat: 'NUMBER' as const,
        prefix: '',
        targetCollectionId: null,
      },
      key: 'owner',
      label: 'Owner',
      options: null,
      required: false,
      type: 'PERSON' as const,
    },
  ],
};

describe('PagesProposalReview', () => {
  it('shows what the block says now and what it would say', () => {
    renderReview(PROPOSAL);

    expect(screen.getByText('Five days')).toBeTruthy();
    expect(screen.getByText('Two days')).toBeTruthy();
    expect(screen.getByText('Waiting for Ana')).toBeTruthy();
  });

  it('shows a change of where a link goes even when the words stay the same', () => {
    const linked = (href: string) => ({
      content: [{ marks: [{ attrs: { href }, type: 'link' }], text: 'Manual', type: 'text' }],
      type: 'paragraph',
    });

    renderReview({
      ...PROPOSAL,
      changes: [
        {
          after: linked('https://other.example'),
          before: linked('https://ok.example'),
          blockId: 'one',
          kind: 'changed',
        },
      ],
    });

    expect(screen.getByText('Manual (https://ok.example)')).toBeTruthy();
    expect(screen.getByText('Manual (https://other.example)')).toBeTruthy();
  });

  it('shows a ticked box and formatting, which are not words', () => {
    const item = (checked: boolean, marks: readonly { type: string }[]) => ({
      attrs: { checked, id: 'one' },
      content: [{ marks, text: 'Sign', type: 'text' }],
      type: 'taskItem',
    });

    renderReview({
      ...PROPOSAL,
      changes: [{ after: item(true, [{ type: 'bold' }]), before: item(false, []), blockId: 'one', kind: 'changed' }],
    });

    expect(screen.getByText('Sign [checked: false]')).toBeTruthy();
    expect(screen.getByText('Sign [bold] [checked: true]')).toBeTruthy();
  });

  it('lets an approver accept, with the accepting button last', () => {
    const handlers = renderReview(PROPOSAL);

    const approve = screen.getByRole('button', { name: 'Approve' });
    const lastButton = approve.parentElement?.lastElementChild;
    fireEvent.click(approve);

    expect(lastButton?.textContent).toBe('Approve');
    expect(handlers.decide).toHaveBeenCalledWith('APPROVED', '');
  });

  it('asks for a reason before rejecting', () => {
    const handlers = renderReview(PROPOSAL);

    const reject = screen.getByRole('button', { name: 'Reject' });
    expect(reject.hasAttribute('disabled')).toBe(true);
    fireEvent.change(screen.getByLabelText('Reason for your answer'), { target: { value: 'Too short' } });
    fireEvent.click(reject);

    expect(handlers.decide).toHaveBeenCalledWith('REJECTED', 'Too short');
  });

  it('marks a title and a property that changed in the page after the proposal', () => {
    renderReview({
      ...PROPOSAL,
      changes: [],
      conflicts: ['title', 'owner'],
      title: { after: 'Refunds', before: 'Returns' },
      values: [{ after: ['ana'], before: null, key: 'owner' }],
    });

    expect(screen.getAllByText('changed on the page since', { exact: false })).toHaveLength(2);
  });

  it('names properties and people as the page does, not by key and id', () => {
    renderReview({ ...PROPOSAL, changes: [], values: [{ after: ['ana'], before: null, key: 'owner' }] });

    expect(screen.getByText('Owner')).toBeTruthy();
    expect(screen.getByText('Ana Rojas')).toBeTruthy();
    expect(screen.queryByText('ana')).toBeNull();
  });

  it('offers the author to redo it on the page as it is when a block moved on', () => {
    const handlers = renderReview({ ...PROPOSAL, canDecide: false, canEdit: true, conflicts: ['one'] });

    fireEvent.click(screen.getByRole('button', { name: 'Redo on the current page' }));

    expect(handlers.rebase).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Apply to the page' })).toBeNull();
  });
});
