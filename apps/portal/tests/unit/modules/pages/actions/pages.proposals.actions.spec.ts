import { beforeEach, describe, expect, it, mock } from 'bun:test';
import { installFetchMock } from '../../../../mocks/global-fetch.mock';
import { createSafeActionMock } from '../../../../mocks/safe-action.mock';

const saved = {
  answers: [],
  authorId: 'luis',
  authorName: 'Luis',
  canApply: false,
  canDecide: false,
  canEdit: true,
  changes: [],
  comments: [],
  conflicts: [],
  createdAt: '2026-12-24T10:00:00.000Z',
  draft: null,
  id: '44444444-4444-4444-8444-444444444444',
  isByAgent: false,
  label: 'Shorter wait',
  reason: '',
  revision: 1,
  sentAt: null,
  status: 'DRAFT' as const,
  title: null,
  trashes: false,
  values: [],
  waitingFor: [],
};

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

let isSendRefused = false;
const fetchMock = mock(async (input: RequestInfo | URL, _init?: RequestInit): Promise<Response> => {
  if (String(input).endsWith('/send') && isSendRefused) return json({ message: 'refused' }, 409);
  return json(String(input).endsWith('/send') ? { ...saved, status: 'OPEN' } : saved);
});

mock.module('server-only', () => ({}));
mock.module('next/cache', () => ({ updateTag: () => undefined }));
mock.module('next/headers', () => ({
  cookies: async () => ({ get: () => ({ value: 'valid-access-token' }) }),
  headers: async () => new Headers(),
}));
mock.module('@/shared/config', () => ({ config: { backendApiUrl: 'https://backend.test' } }));
mock.module('@/lib/safe-action', createSafeActionMock);
mock.module('@/shared/lib/with-action.lib', () => ({
  withAction: async (_meta: unknown, operation: () => Promise<unknown>) => operation(),
}));

const { savePageProposalAction } = await import('@/modules/pages/proposals/server/actions/pages.proposals.actions');

const writing = {
  content: {
    content: [{ content: [], type: 'paragraph' as const }],
    schemaVersion: 1 as const,
    type: 'doc' as const,
  },
  label: 'Shorter wait',
  pageId: '22222222-2222-4222-8222-222222222222',
  proposalId: null,
  reason: '',
  spaceId: '11111111-1111-4111-8111-111111111111',
  title: 'Runbook',
  trashes: false,
};

describe('savePageProposalAction', () => {
  beforeEach(() => {
    isSendRefused = false;
    fetchMock.mockClear();
  });

  it('saves and then sends for review', async () => {
    const result = await savePageProposalAction({ ...writing, shouldSend: true });

    expect(result).toEqual({ data: { proposal: { ...saved, status: 'OPEN' }, sendFailed: false } });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('keeps the draft it saved when sending it is refused', async () => {
    isSendRefused = true;

    const result = await savePageProposalAction({ ...writing, shouldSend: true });

    expect(result).toEqual({ data: { proposal: saved, sendFailed: true } });
  });
});

installFetchMock(fetchMock);
