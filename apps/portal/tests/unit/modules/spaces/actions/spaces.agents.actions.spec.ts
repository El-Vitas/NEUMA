import { beforeEach, describe, expect, it, mock } from 'bun:test';
import { installFetchMock } from '../../../../mocks/global-fetch.mock';
import { createSafeActionMock } from '../../../../mocks/safe-action.mock';

const spaceId = '11111111-1111-4111-8111-111111111111';

const fetchMock = mock(
  async (_input: RequestInfo | URL, _init?: RequestInit): Promise<Response> =>
    new Response(JSON.stringify({ agentRules: null, guideIds: ['guide-1'] }), {
      headers: { 'content-type': 'application/json' },
    }),
);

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

const { saveSpaceAgentContextAction } = await import('@/modules/spaces/server/actions/spaces.agents.actions');

describe('saveSpaceAgentContextAction', () => {
  beforeEach(() => fetchMock.mockClear());

  it('saves emptied rules as no rules, next to the guides', async () => {
    const result = await saveSpaceAgentContextAction({ agentRules: '', guideIds: ['guide-1'], spaceId });

    expect(result).toEqual({ data: { agentRules: null, guideIds: ['guide-1'] } });
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({
      agentRules: null,
      guideIds: ['guide-1'],
    });
  });
});

installFetchMock(fetchMock);
