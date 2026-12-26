import { beforeEach, describe, expect, it, mock } from 'bun:test';
import { installFetchMock } from '../../../../mocks/global-fetch.mock';
import { createSafeActionMock } from '../../../../mocks/safe-action.mock';

const spaceId = '11111111-1111-4111-8111-111111111111';
const pageId = '22222222-2222-4222-8222-222222222222';
const guides = [{ id: 'guide-1', summary: 'How we write', title: 'Writing' }];

const json = (body: unknown): Response =>
  new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

const fetchMock = mock(async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  if (init?.method !== 'PATCH') return json(guides);
  return json(String(input).endsWith('guides') ? { agentGuideIds: ['guide-1'] } : { agentGuideSummary: null });
});
const updatedTags: string[] = [];

mock.module('server-only', () => ({}));
mock.module('next/cache', () => ({ updateTag: (tag: string) => updatedTags.push(tag) }));
mock.module('next/headers', () => ({
  cookies: async () => ({ get: () => ({ value: 'valid-access-token' }) }),
  headers: async () => new Headers(),
}));
mock.module('@/shared/config', () => ({ config: { backendApiUrl: 'https://backend.test' } }));
mock.module('@/lib/safe-action', createSafeActionMock);
mock.module('@/shared/lib/with-action.lib', () => ({
  withAction: async (_meta: unknown, operation: () => Promise<unknown>) => operation(),
}));

const { listAgentGuidesAction, setPageAgentGuideAction, setPageAgentGuidesAction } = await import(
  '@/modules/pages/server/actions/pages.agent-guides.actions'
);

const sentBody = (): unknown => JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));

describe('the agent guide actions', () => {
  beforeEach(() => {
    updatedTags.length = 0;
    fetchMock.mockClear();
  });

  it('lists the guides a page of the space can take', async () => {
    const result = await listAgentGuidesAction({ pageId, spaceId });

    expect(result).toEqual({ data: guides });
  });

  it('sends a blank summary as no summary, so the page stops being a guide', async () => {
    const result = await setPageAgentGuideAction({ pageId, spaceId, summary: '   ' });

    expect(result).toEqual({ data: { agentGuideSummary: null } });
    expect(sentBody()).toEqual({ summary: null });
    expect(updatedTags).toHaveLength(1);
  });

  it('attaches the chosen guides with their reach', async () => {
    const result = await setPageAgentGuidesAction({ guideIds: ['guide-1'], pageId, scope: 'page', spaceId });

    expect(result).toEqual({ data: { agentGuideIds: ['guide-1'] } });
    expect(sentBody()).toEqual({ guideIds: ['guide-1'], scope: 'page' });
    expect(updatedTags).toHaveLength(1);
  });
});

installFetchMock(fetchMock);
