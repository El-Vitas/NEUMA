import { describe, expect, it, mock } from 'bun:test';
import { installFetchMock } from '../../../../mocks/global-fetch.mock';
import { createSafeActionMock } from '../../../../mocks/safe-action.mock';

let cookieValue: string | undefined;
const saved = { agentRules: 'Cite sources.', agentRulesScope: 'section' as const };
const fetchMock = mock(
  async (_input: RequestInfo | URL, _init?: RequestInit): Promise<Response> =>
    new Response(JSON.stringify(saved), { status: 200, headers: { 'content-type': 'application/json' } }),
);
const updateTagMock = mock(() => undefined);

mock.module('server-only', () => ({}));
mock.module('next/cache', () => ({ updateTag: updateTagMock }));
mock.module('next/headers', () => ({
  cookies: async () => ({ get: () => (cookieValue === undefined ? undefined : { value: cookieValue }) }),
  headers: async () => new Headers(),
}));
mock.module('@/shared/config', () => ({ config: { backendApiUrl: 'https://backend.test' } }));
mock.module('@/lib/safe-action', createSafeActionMock);
mock.module('@/shared/lib/with-action.lib', () => ({
  withAction: async (_meta: unknown, operation: () => Promise<unknown>) => operation(),
}));

const { setPageAgentRulesAction } = await import('@/modules/pages/server/actions/pages.agent-rules.actions');

const spaceId = '11111111-1111-4111-8111-111111111111';
const pageId = '22222222-2222-4222-8222-222222222222';

describe('setPageAgentRulesAction', () => {
  it('rejects without an access token and without an outbound request', async () => {
    cookieValue = undefined;
    fetchMock.mockClear();

    const result = await setPageAgentRulesAction({ agentRules: 'Rule', agentRulesScope: 'section', pageId, spaceId });

    expect(result).toEqual({ serverError: 'forbidden' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends the rules with their scope and only returns the saved rule fields', async () => {
    cookieValue = 'valid-access-token';
    fetchMock.mockClear();
    updateTagMock.mockClear();

    const result = await setPageAgentRulesAction({
      agentRules: '  Cite sources.  ',
      agentRulesScope: 'space',
      pageId,
      spaceId,
    });

    expect(result).toEqual({ data: saved });
    const [url, requestInit] = fetchMock.mock.calls[0] ?? [];
    expect(String(url)).toContain(`/spaces/${spaceId}/pages/${pageId}/agent-rules`);
    expect(requestInit?.method).toBe('PATCH');
    expect(JSON.parse(String(requestInit?.body))).toEqual({
      agentRules: 'Cite sources.',
      agentRulesScope: 'space',
    });
    expect(updateTagMock).toHaveBeenCalled();
  });

  it('sends nulls when the rules are cleared', async () => {
    cookieValue = 'valid-access-token';
    fetchMock.mockClear();
    fetchMock.mockImplementationOnce(
      async () =>
        new Response(JSON.stringify({ agentRules: null, agentRulesScope: null }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    );

    await setPageAgentRulesAction({ agentRules: '   ', pageId, spaceId });

    const [, requestInit] = fetchMock.mock.calls[0] ?? [];
    expect(JSON.parse(String(requestInit?.body))).toEqual({ agentRules: null, agentRulesScope: null });
  });
});

installFetchMock(fetchMock);
