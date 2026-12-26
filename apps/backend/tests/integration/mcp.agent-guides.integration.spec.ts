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
const SUMMARY = 'How to write any document here';
const GUIDE_TEXT = 'Every paragraph ends with a date.';

const pageContent = (text: string): PageContent => ({
  content: [{ content: [{ text, type: 'text' }], type: 'paragraph' }],
  schemaVersion: 1,
  type: 'doc',
});

interface FetchedGuides {
  readonly page: {
    readonly guide?: { readonly revision: string; readonly summary: string };
    readonly guides?: readonly { id: string; summary: string; title: string; url: string; version: string }[];
  };
}

describe('Page agent guides (Integration)', () => {
  let testApp: TestApp;
  let baseUrl: string;
  let adminToken = '';
  let editorToken = '';
  let secret = '';
  let spaceId = '';
  let guideId = '';
  let folderId = '';
  let childId = '';

  const api = () => request(testApp.getServer());

  const signIn = async (prefix: string, role: 'ADMIN' | 'WORKER'): Promise<string> => {
    const email = `${prefix}-${String(Date.now())}@test.com`;
    await createAccount(testApp, { email, name: 'Ana Pérez', password: PASSWORD });
    await testApp.get(PrismaService).models.User.where({ email }).updateFirst({ role });
    return (await loginUser(testApp, email, PASSWORD)).accessToken;
  };

  const createPage = async (title: string, text: string, parent: null | string = null): Promise<string> => {
    const response = await api()
      .post(`/api/v1/spaces/${spaceId}/pages`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ content: pageContent(text), parentId: parent, title })
      .expect(201);
    return (response.body as { id: string }).id;
  };

  const markGuide = (pageId: string, token: string, summary: null | string) =>
    api()
      .patch(`/api/v1/spaces/${spaceId}/pages/${pageId}/agent-guide`)
      .set('Authorization', `Bearer ${token}`)
      .send({ summary });

  const attachGuides = (pageId: string, token: string, guideIds: readonly string[]) =>
    api()
      .patch(`/api/v1/spaces/${spaceId}/pages/${pageId}/agent-guides`)
      .set('Authorization', `Bearer ${token}`)
      .send({ guideIds, scope: 'section' });

  const fetchPage = async (address: string) => {
    const result = await callMcpTool(baseUrl, secret, 'fetch', { address });
    return { page: (result.structuredContent as FetchedGuides).page, text: readMcpText(result) };
  };

  const writeInChild = (ruleRevisions?: readonly { id: string; revision: string }[]) =>
    callMcpTool(baseUrl, secret, 'insert_blocks', {
      blocks: [{ text: 'A new line', type: 'paragraph' }],
      page: childId,
      ...(ruleRevisions === undefined ? {} : { ruleRevisions }),
    });

  beforeAll(async () => {
    testApp = await bootstrapTestApp();
    baseUrl = await listenForMcp(testApp);
    adminToken = await signIn('guides-admin', 'ADMIN');
    editorToken = await signIn('guides-editor', 'WORKER');
    const space = await api()
      .post('/api/v1/spaces')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Guides', slug: `guides-${String(Date.now())}`, visibility: SpaceVisibility.PUBLIC_INTERNAL })
      .expect(201);
    spaceId = (space.body as { id: string }).id;
    guideId = await createPage('Writing', GUIDE_TEXT);
    folderId = await createPage('Folder', 'Folder');
    childId = await createPage('Child', 'Child', folderId);
    const token = await api()
      .post('/api/v1/access-tokens')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ access: { allSpaces: [pagesRead, pagesWrite, pagesManage], pages: [], spaces: [] }, name: 'Guides test' })
      .expect(201);
    secret = (token.body as { secret: string }).secret;
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('lets only an administrator mark a guide and attach it, with a summary of at most 100 characters', async () => {
    await markGuide(guideId, editorToken, SUMMARY).expect(403);
    await markGuide(guideId, adminToken, 'x'.repeat(101)).expect(400);
    await markGuide(guideId, adminToken, SUMMARY).expect(200);
    await attachGuides(folderId, editorToken, [guideId]).expect(403);
    await attachGuides(folderId, adminToken, [childId]).expect(400);
    await attachGuides(folderId, adminToken, [guideId]).expect(200);
  });

  it('keeps a guide already attached that is no longer offered, instead of refusing the save', async () => {
    await markGuide(guideId, adminToken, null).expect(200);

    await attachGuides(folderId, adminToken, [guideId]).expect(200);

    await markGuide(guideId, adminToken, SUMMARY).expect(200);
  });

  it('refuses a client transaction that writes the guide keys', async () => {
    for (const key of ['agentGuide', 'agentGuides']) {
      await api()
        .post('/api/v1/transactions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          spaceId,
          transactions: [
            {
              id: crypto.randomUUID(),
              operations: [
                {
                  args: { [key]: null },
                  command: 'update',
                  path: ['properties'],
                  pointer: { id: folderId, table: 'block' },
                },
              ],
            },
          ],
        })
        .expect(400);
    }
  });

  it('shows a subpage only the name, summary, version and link of the guide, never its text', async () => {
    const { page, text } = await fetchPage(childId);

    expect(page.guides).toHaveLength(1);
    expect(page.guides?.[0]).toMatchObject({ id: guideId, summary: SUMMARY, title: 'Writing' });
    expect(page.guides?.[0]?.version).toHaveLength(4);
    expect(text).toContain(page.guides?.[0]?.url ?? 'missing');
    expect(text).not.toContain(GUIDE_TEXT);
  });

  it('refuses a write until the guide has been opened, without handing over the revision', async () => {
    const refused = await writeInChild();
    const revision = (await fetchPage(guideId)).page.guide?.revision ?? '';

    expect(refused.isError).toBe(true);
    expect(readMcpText(refused)).toContain(guideId);
    expect(readMcpText(refused)).not.toContain(revision);
    expect(revision).toHaveLength(12);

    const accepted = await writeInChild([{ id: guideId, revision }]);
    expect(accepted.isError ?? false).toBe(false);
  });

  it('asks for the guide again once it changes', async () => {
    const before = (await fetchPage(guideId)).page.guide?.revision ?? '';
    await markGuide(guideId, adminToken, 'A different summary').expect(200);

    expect((await writeInChild([{ id: guideId, revision: before }])).isError).toBe(true);
  });

  it('lets an agent allowed to manage pages mark and attach guides, naming the ones that exist', async () => {
    const otherGuideId = await createPage('Reviewing', 'Read it twice.');

    const marked = await callMcpTool(baseUrl, secret, 'update_page', {
      guideSummary: 'How to review',
      page: otherGuideId,
    });
    const refused = await callMcpTool(baseUrl, secret, 'update_page', {
      guides: { pages: [childId], scope: 'section' },
      page: folderId,
    });
    const attached = await callMcpTool(baseUrl, secret, 'update_page', {
      guides: { pages: [guideId, otherGuideId], scope: 'section' },
      page: folderId,
      ruleRevisions: [{ id: guideId, revision: (await fetchPage(guideId)).page.guide?.revision ?? '' }],
    });

    expect(marked.isError ?? false).toBe(false);
    expect(refused.isError).toBe(true);
    expect(attached.isError ?? false).toBe(false);
    expect((await fetchPage(childId)).page.guides).toHaveLength(2);
  });

  it('names the existing guides when asked to attach a page that is not one', async () => {
    const response = await attachGuides(folderId, adminToken, [childId]).expect(400);

    expect(JSON.stringify(response.body)).toContain(guideId);
  });

  it('keeps rules and guides for one page only out of its subpages', async () => {
    const soloId = await createPage('Solo', 'Solo');
    const underId = await createPage('Under', 'Under', soloId);
    await api()
      .patch(`/api/v1/spaces/${spaceId}/pages/${soloId}/agent-rules`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ agentRules: 'Only here.', agentRulesScope: 'page' })
      .expect(200);
    await api()
      .patch(`/api/v1/spaces/${spaceId}/pages/${soloId}/agent-guides`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ guideIds: [guideId], scope: 'page' })
      .expect(200);

    const own = await fetchPage(soloId);
    const under = await fetchPage(underId);

    expect(own.page.guides).toHaveLength(1);
    expect(own.text).toContain('Solo (only this page');
    expect(under.page.guides).toBeUndefined();
    expect(under.text).not.toContain('Solo (');
  });

  it('leaves a guide outside the reach of the token out of what it shows', async () => {
    await markGuide(guideId, adminToken, SUMMARY).expect(200);
    await attachGuides(folderId, adminToken, [guideId]).expect(200);
    const narrow = await api()
      .post('/api/v1/access-tokens')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        access: { allSpaces: [], pages: [{ pageId: folderId, permissions: [pagesRead] }], spaces: [] },
        name: 'Only the folder',
      })
      .expect(201);

    const result = await callMcpTool(baseUrl, (narrow.body as { secret: string }).secret, 'fetch', {
      address: childId,
    });

    expect(result.isError ?? false).toBe(false);
    expect((result.structuredContent as FetchedGuides).page.guides).toBeUndefined();
    expect(readMcpText(result)).not.toContain(SUMMARY);
  });

  it('stops asking for a page that is no longer a guide', async () => {
    await attachGuides(folderId, adminToken, [guideId]).expect(200);
    await markGuide(guideId, adminToken, null).expect(200);

    expect((await fetchPage(childId)).page.guides).toBeUndefined();
    expect((await writeInChild()).isError ?? false).toBe(false);
  });
});
