import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { SpaceVisibility } from '@neuma/db';
import { ACCESS_TOKEN_PERMISSIONS, type PageContent } from '@neuma/shared';
import request from 'supertest';
import { PrismaService } from '@/prisma/prisma.service';
import { createAccount, loginUser } from '../helpers/auth.helper';
import { callMcpTool, listenForMcp, readMcpText } from '../helpers/mcp.helper';
import { bootstrapTestApp, type TestApp } from '../helpers/test-app.helper';

const PASSWORD = 'plainPassword123';
const { pagesRead, pagesWrite } = ACCESS_TOKEN_PERMISSIONS;

interface Session {
  readonly token: string;
}

interface PageResponse {
  readonly agentRules?: null | string;
  readonly agentRulesScope?: null | string;
  readonly id: string;
}

const pageContent = (text: string): PageContent => ({
  content: [{ content: [{ text, type: 'text' }], type: 'paragraph' }],
  schemaVersion: 1,
  type: 'doc',
});

describe('Page agent rules (Integration)', () => {
  let testApp: TestApp;
  let baseUrl: string;
  let owner: Session;
  let spaceId = '';
  let parentId = '';
  let childId = '';
  let hostId = '';

  const api = () => request(testApp.getServer());

  const createSpace = async (name: string): Promise<string> => {
    const response = await api()
      .post('/api/v1/spaces')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ name, slug: `${name.toLowerCase()}-${String(Date.now())}`, visibility: SpaceVisibility.PUBLIC_INTERNAL })
      .expect(201);
    return (response.body as PageResponse).id;
  };

  const createPage = async (title: string, parent: string | null = null): Promise<string> => {
    const response = await api()
      .post(`/api/v1/spaces/${spaceId}/pages`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ content: pageContent(title), parentId: parent, title })
      .expect(201);
    return (response.body as PageResponse).id;
  };

  const setRules = (pageId: string, token: string, body: Record<string, unknown>) =>
    api()
      .patch(`/api/v1/spaces/${spaceId}/pages/${pageId}/agent-rules`)
      .set('Authorization', `Bearer ${token}`)
      .send(body);

  const tokenFor = async (): Promise<string> => {
    const response = await api()
      .post('/api/v1/access-tokens')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        access: { allSpaces: [pagesRead, pagesWrite], pages: [], spaces: [] },
        name: `Agent rules test ${String(Date.now())}`,
      })
      .expect(201);
    return (response.body as { secret: string }).secret;
  };

  beforeAll(async () => {
    testApp = await bootstrapTestApp();
    baseUrl = await listenForMcp(testApp);
    const email = `agent-rules-owner-${String(Date.now())}@test.com`;
    await createAccount(testApp, { email, name: 'Ana Pérez', password: PASSWORD });
    await testApp.get(PrismaService).models.User.where({ email }).update({ role: 'ADMIN' });
    const session = await loginUser(testApp, email, PASSWORD);
    owner = { token: session.accessToken };
    spaceId = await createSpace('Documentos');
    parentId = await createPage('Manual');
    childId = await createPage('Instalación', parentId);
    hostId = await createPage('Reglas del espacio');
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('hands the space and ancestor rules to an agent that opens a child page, and honors acknowledgements', async () => {
    const spaceRules = 'Use British spelling in this space.';
    const parentRules = 'Every command goes in a code block.';
    await setRules(hostId, owner.token, { agentRules: spaceRules, agentRulesScope: 'space' }).expect(200);
    await setRules(parentId, owner.token, { agentRules: parentRules, agentRulesScope: 'section' }).expect(200);

    const secret = await tokenFor();
    const first = await callMcpTool(baseUrl, secret, 'fetch', { address: childId });
    const page = first.structuredContent as {
      page: { rules?: { content: string; id: string; revision: string; scope: string }[] };
    };
    expect(page.page.rules?.map((rule) => ({ content: rule.content, id: rule.id, scope: rule.scope }))).toEqual([
      { content: spaceRules, id: hostId, scope: 'space' },
      { content: parentRules, id: parentId, scope: 'section' },
    ]);
    expect(readMcpText(first)).toContain(spaceRules);
    expect(readMcpText(first)).toContain(parentRules);

    const acknowledged = (page.page.rules ?? []).map((rule) => ({ id: rule.id, revision: rule.revision }));
    const second = await callMcpTool(baseUrl, secret, 'fetch', {
      acknowledgedRules: acknowledged,
      address: childId,
    });
    expect((second.structuredContent as { page: { rules?: unknown } }).page.rules).toBeUndefined();
    expect(readMcpText(second)).not.toContain(spaceRules);

    const portal = await api()
      .get(`/api/v1/spaces/${spaceId}/pages/${childId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);
    expect((portal.body as PageResponse).agentRules).toBeUndefined();
  });

  it('keeps whole-space rules for workspace administrators, and lets editors clear their page rules', async () => {
    const workerEmail = `agent-rules-worker-${String(Date.now())}@test.com`;
    await createAccount(testApp, { email: workerEmail, name: 'Luis Soto', password: PASSWORD });
    await testApp.get(PrismaService).models.User.where({ email: workerEmail }).update({ role: 'WORKER' });
    const worker = await loginUser(testApp, workerEmail, PASSWORD);

    await setRules(hostId, worker.accessToken, { agentRules: 'Steer the space.', agentRulesScope: 'space' }).expect(
      403,
    );
    await setRules(hostId, worker.accessToken, { agentRules: null }).expect(403);
    await setRules(hostId, worker.accessToken, { agentRules: 'Downgraded', agentRulesScope: 'section' }).expect(403);
    const spaceRule = await api()
      .get(`/api/v1/spaces/${spaceId}/pages/${hostId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);
    expect(spaceRule.body).toMatchObject({
      agentRules: 'Use British spelling in this space.',
      agentRulesScope: 'space',
    });
    await setRules(childId, worker.accessToken, { agentRules: 'Local rule.', agentRulesScope: 'section' }).expect(200);

    const saved = await api()
      .get(`/api/v1/spaces/${spaceId}/pages/${childId}`)
      .set('Authorization', `Bearer ${worker.accessToken}`)
      .expect(200);
    expect(saved.body).toMatchObject({ agentRules: 'Local rule.', agentRulesScope: 'section' });

    await setRules(childId, owner.token, { agentRules: null }).expect(200);
    const cleared = await api()
      .get(`/api/v1/spaces/${spaceId}/pages/${childId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);
    expect((cleared.body as PageResponse).agentRules).toBeUndefined();
  });
});
