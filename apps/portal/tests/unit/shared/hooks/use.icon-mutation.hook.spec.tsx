import { describe, expect, it } from 'bun:test';
import { act, renderHook, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { Toaster } from 'sonner';
import { useIconMutation } from '@/shared/hooks/use.icon-mutation.hook';
import en from '../../../../messages/en.json';

const Providers = ({ children }: { readonly children: ReactNode }) => (
  <NextIntlClientProvider locale="en" messages={en}>
    <Toaster />
    {children}
  </NextIntlClientProvider>
);

const refuseWith = async (serverError: string): Promise<void> => {
  const { result } = renderHook(
    () =>
      useIconMutation(
        () => undefined,
        () => undefined,
      ),
    { wrapper: Providers },
  );
  await act(async () => {
    result.current.runIconMutation(async () => ({ serverError }));
  });
};

describe('useIconMutation when the API refuses', () => {
  it('says the page is locked when the icon cannot change because the page is locked', async () => {
    await refuseWith('locked');

    expect(await screen.findByText(en.errors.reasons.locked)).toBeDefined();
  });

  it('says there is no permission when the refusal is forbidden', async () => {
    await refuseWith('forbidden');

    expect(await screen.findByText(en.errors.reasons.forbidden)).toBeDefined();
  });

  it('says the server could not be reached when the action rejects', async () => {
    const { result } = renderHook(
      () =>
        useIconMutation(
          () => undefined,
          () => undefined,
        ),
      { wrapper: Providers },
    );

    await act(async () => {
      result.current.runIconMutation(async () => Promise.reject(new Error('offline')));
    });

    expect(await screen.findByText(en.errors.reasons.offline)).toBeDefined();
  });
});

describe('useIconMutation while the icon dialog stays open', () => {
  it('reports the change without closing the dialog', async () => {
    const changes: number[] = [];
    const closes: number[] = [];
    const { result } = renderHook(
      () =>
        useIconMutation(
          () => changes.push(1),
          () => closes.push(1),
        ),
      { wrapper: Providers },
    );

    await act(async () => {
      result.current.runIconMutationKeepingOpen(async () => ({ data: { ok: true } }));
    });

    expect(changes).toHaveLength(1);
    expect(closes).toHaveLength(0);
  });
});
