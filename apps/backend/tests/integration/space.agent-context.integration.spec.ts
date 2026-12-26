import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { SpaceVisibility } from '@neuma/db';
import { ACCESS_TOKEN_PERMISSIONS, type PageContent } from '@neuma/shared';
import request from 'supertest';
import { PrismaService } from '@/prisma/prisma.service';
import { createAccount, loginUser } from '../helpers/auth.helper';
import { callMcpTool, listenForMcp, readMcpText } from '../helpers/mcp.helper';
import { bootstrapTestApp, type TestApp } from '../helpers/test-app.helper';

const PASSWORD = 'plainPassword123';
const { pagesManage, pagesRead, pagesWrite } = ACCESS_TOKEN_PERMISSIONS;
const RULES = 'Use British spelling in this space.';
const SPACE_NAME = 'Space context';

interface Revision {
  readonly id: string;
  readonly revision: string;
}

const pageContent = (text: string): PageContent => ({
  content: [{ content: [{ text, type: 'text' }], type: 'paragraph' }],
  schemaVersion: 1,
  type: 'doc',
});

describe('Space agent context (Integration)', () => {
  let testApp: TestApp;
  let baseUrl: string;
  let adminToken = '';
  let editorToken = '';
  let secret = '';
  let spaceId = '';
  let guideId = '';
  let pageId = '';

  const api = () => request(testApp.getServer());

  const signIn = async (prefix: string, role: 'ADMIN' | 'WORKER'): Promise<string> => {
    const email = `${prefix}-${String(Date.now())}@test.com`;
    await createAccount(testApp, { email, name: 'Ana Pérez', password: PASSWORD });
    await testApp.get(PrismaService).models.User.where({ email }).updateFirst({ role });
    return (await loginUser(testApp, email, PASSWORD)).accessToken;
  };

  const createPage = async (title: string): Promise<string> => {
    const response = await api()
      .post(`/api/v1/spaces/${spaceId}/pages`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ content: pageContent(title), parentId: null, title })
      .expect(201);
    return (response.body as { id: string }).id;
  };

  const saveContext = (token: string, body: Record<string, unknown>) =>
    api().put(`/api/v1/spaces/${spaceId}/agent-context`).set('Authorization', `Bearer ${token}`).send(body);

  const fetchRevisions = async (): Promise<readonly Revision[]> => {
    const result = await callMcpTool(baseUrl, secret, 'fetch', { address: pageId, includeRules: true });
    return (result.structuredContent as { page: { rules: readonly Revision[] } }).page.rules.map(
      ({ id, revision }) => ({ id, revision }),
    );
  };

  beforeAll(async () => {
    testApp = await bootstrapTestApp();
    baseUrl = await listenForMcp(testApp);
    adminToken = await signIn('context-admin', 'ADMIN');
    editorToken = await signIn('context-editor', 'WORKER');
    const space = await api()
      .post('/api/v1/spaces')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: SPACE_NAME, slug: `context-${String(Date.now())}`, visibility: SpaceVisibility.PUBLIC_INTERNAL })
      .expect(201);
    spaceId = (space.body as { id: string }).id;
    guideId = await createPage('Writing');
    pageId = await createPage('Manual');
    await api()
      .patch(`/api/v1/spaces/${spaceId}/pages/${guideId}/agent-guide`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ summary: 'How to write' })
      .expect(200);
    const token = await api()
      .post('/api/v1/access-tokens')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ access: { allSpaces: [pagesRead, pagesWrite, pagesManage], pages: [], spaces: [] }, name: 'Context' })
      .expect(201);
    secret = (token.body as { secret: string }).secret;
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('lets only an administrator read and save the rules and guides of a space', async () => {
    await saveContext(editorToken, { agentRules: RULES, guideIds: [] }).expect(403);
    await api()
      .get(`/api/v1/spaces/${spaceId}/agent-context`)
      .set('Authorization', `Bearer ${editorToken}`)
      .expect(403);
    await saveContext(adminToken, { agentRules: 'x'.repeat(4001), guideIds: [] }).expect(400);
    await saveContext(adminToken, { agentRules: null, guideIds: [pageId] }).expect(400);

    await saveContext(adminToken, { agentRules: RULES, guideIds: [guideId] }).expect(200);

    const saved = await api()
      .get(`/api/v1/spaces/${spaceId}/agent-context`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(saved.body).toEqual({ agentRules: RULES, guideIds: [guideId] });
  });

  it('no longer takes a whole-space scope on a page', async () => {
    await api()
      .patch(`/api/v1/spaces/${spaceId}/pages/${pageId}/agent-rules`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ agentRules: RULES, agentRulesScope: 'space' })
      .expect(400);
    await api()
      .patch(`/api/v1/spaces/${spaceId}/pages/${pageId}/agent-guides`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ guideIds: [guideId], scope: 'space' })
      .expect(400);
  });

  it('gives every page of the space its rules and guides, and asks for both before writing', async () => {
    const result = await callMcpTool(baseUrl, secret, 'fetch', { address: pageId });
    const page = (result.structuredContent as { page: { guides: { id: string }[]; rules: unknown[] } }).page;

    expect(page.rules).toEqual([{ id: spaceId, scope: 'space', title: SPACE_NAME }]);
    expect(page.guides.map((guide) => guide.id)).toEqual([guideId]);
    expect(readMcpText(result)).not.toContain(RULES);

    const refused = await callMcpTool(baseUrl, secret, 'create_page', { space: spaceId, title: 'Root page' });
    expect(refused.isError).toBe(true);
    expect(readMcpText(refused)).toContain(RULES);
    expect(readMcpText(refused)).toContain(guideId);
  });

  it('lets an agent allowed to manage pages change them once it has read what is there', async () => {
    const guide = await callMcpTool(baseUrl, secret, 'fetch', { address: guideId });
    const guideRevision = (guide.structuredContent as { page: { guide: { revision: string } } }).page.guide.revision;
    const blind = await callMcpTool(baseUrl, secret, 'update_space_agent_context', {
      rules: 'Overwritten blind.',
      space: spaceId,
    });

    const changed = await callMcpTool(baseUrl, secret, 'update_space_agent_context', {
      guides: [],
      rules: 'Write in Spanish.',
      ruleRevisions: [...(await fetchRevisions()), { id: guideId, revision: guideRevision }],
      space: spaceId,
    });

    expect(blind.isError).toBe(true);
    expect(changed.isError ?? false).toBe(false);
    const saved = await api()
      .get(`/api/v1/spaces/${spaceId}/agent-context`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(saved.body).toEqual({ agentRules: 'Write in Spanish.', guideIds: [] });
  });

  it('keeps a chosen guide that is no longer offered, instead of refusing or dropping it', async () => {
    await saveContext(adminToken, { agentRules: RULES, guideIds: [guideId] }).expect(200);
    await api()
      .patch(`/api/v1/spaces/${spaceId}/pages/${guideId}/agent-guide`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ summary: null })
      .expect(200);

    const saved = await saveContext(adminToken, { agentRules: 'New rules.', guideIds: [guideId] }).expect(200);

    expect(saved.body).toEqual({ agentRules: 'New rules.', guideIds: [guideId] });
  });
});
