import { beforeEach, describe, expect, it, mock } from 'bun:test';
import { installFetchMock } from '../../../../mocks/global-fetch.mock';
import { createSafeActionMock } from '../../../../mocks/safe-action.mock';

const spaceId = '11111111-1111-4111-8111-111111111111';
const pageId = '22222222-2222-4222-8222-222222222222';

const review = {
  approvers: [],
  canDecide: false,
  canManage: false,
  expiresAt: null,
  isProtected: false,
  requestedById: null,
  revision: 'abc',
  status: 'NONE',
};

const page = {
  canEdit: true,
  content: { content: [{ content: [], type: 'paragraph' }], schemaVersion: 1, type: 'doc' },
  cover: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  createdBy: null,
  hasOwnPermissions: false,
  id: pageId,
  lifecycle: 'ACTIVE',
  lockedAt: null,
  order: 0,
  owner: null,
  parentId: null,
  propertyValues: null,
  spaceId,
  title: 'Runbook',
  updatedAt: '2026-12-24T10:00:00.000Z',
  updatedBy: null,
  verificationExpiresAt: null,
  verifiedAt: null,
  verifiedBy: null,
  version: 1,
};

const event = {
  actorName: 'Ana',
  approverNames: ['Luis'],
  createdAt: '2026-12-24T10:00:00.000Z',
  id: 'event',
  isByAgent: false,
  kind: 'APPROVERS_CHANGED',
};

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

let isHistoryRefused = false;
const fetchMock = mock(async (input: RequestInfo | URL, _init?: RequestInit): Promise<Response> => {
  const url = String(input);
  if (url.endsWith('/history')) return isHistoryRefused ? json({ message: 'denied' }, 403) : json({ events: [event] });
  return json(url.includes('/review') ? review : page);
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

const { readPageReviewAction } = await import('@/modules/pages/trust/server/actions/pages.review.actions');

describe('readPageReviewAction', () => {
  beforeEach(() => {
    isHistoryRefused = false;
    fetchMock.mockClear();
  });

  it('gives the record to somebody who edits the page and neither manages nor approves it', async () => {
    const result = await readPageReviewAction({ pageId, spaceId });

    expect(result).toEqual({ data: expect.objectContaining({ history: [event] }) });
  });

  it('answers an empty record to somebody the server refuses it', async () => {
    isHistoryRefused = true;

    const result = await readPageReviewAction({ pageId, spaceId });

    expect(result).toEqual({ data: expect.objectContaining({ history: [] }) });
  });
});

installFetchMock(fetchMock);
