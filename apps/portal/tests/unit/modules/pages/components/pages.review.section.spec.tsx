import { describe, expect, it, mock } from 'bun:test';
import type { PageReview } from '@neuma/shared';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { PagesReviewSection } from '@/modules/pages/trust/components/pages.review.section';
import en from '../../../../../messages/en.json';

const PENDING: PageReview = {
  approvers: [{ decidedAt: null, decision: 'PENDING', isByAgent: false, name: 'Ana', userId: 'ana' }],
  canDecide: true,
  canManage: true,
  expiresAt: null,
  isProtected: false,
  requestedById: 'ana',
  revision: 'abc',
  status: 'PENDING',
};

const PEOPLE = [
  { email: 'ana@example.com', id: 'ana', name: 'Ana' },
  { email: 'luis@example.com', id: 'luis', name: 'Luis' },
];

const renderSection = (review: PageReview) => {
  const onSave = mock((_approverIds: readonly string[]) => undefined);
  const onDecide = mock((_accepted: boolean) => undefined);
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <PagesReviewSection
        isPending={false}
        onDecide={onDecide}
        onSave={onSave}
        personOptions={PEOPLE}
        review={review}
      />
    </NextIntlClientProvider>,
  );
  return { onDecide, onSave };
};

describe('PagesReviewSection', () => {
  it('saves the people chosen to approve', () => {
    const { onSave } = renderSection(PENDING);

    fireEvent.click(screen.getByRole('checkbox', { name: 'Luis' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save approvers' }));

    expect(onSave).toHaveBeenCalledWith(['ana', 'luis']);
  });

  it('lets an approver accept, with the accepting button last', () => {
    const { onDecide } = renderSection(PENDING);

    const approve = screen.getByRole('button', { name: 'Approve' });
    const lastButton = approve.parentElement?.lastElementChild;
    fireEvent.click(approve);

    expect(lastButton?.textContent).toBe('Approve');
    expect(onDecide).toHaveBeenCalledWith(true);
  });

  it('only shows who approves to someone who can neither choose nor decide', () => {
    renderSection({ ...PENDING, canDecide: false, canManage: false });

    expect(screen.getByText('Ana')).toBeDefined();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
