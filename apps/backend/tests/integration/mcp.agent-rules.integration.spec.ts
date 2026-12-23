import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { SpaceVisibility } from '@neuma/db';
import { ACCESS_TOKEN_PERMISSIONS, type AccessTokenPermission, type PageContent } from '@neuma/shared';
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

  const tokenFor = async (allSpaces: readonly AccessTokenPermission[] = [pagesRead, pagesWrite]): Promise<string> => {
    const response = await api()
      .post('/api/v1/access-tokens')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        access: { allSpaces, pages: [], spaces: [] },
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

  it('lists the rules as an index with title, scope and id, and sends their full text only when includeRules asks for it', async () => {
    const spaceRules = 'Use British spelling in this space.';
    const parentRules = 'Every command goes in a code block.';
    await setRules(hostId, owner.token, { agentRules: spaceRules, agentRulesScope: 'space' }).expect(200);
    await setRules(parentId, owner.token, { agentRules: parentRules, agentRulesScope: 'section' }).expect(200);

    const secret = await tokenFor();
    const first = await callMcpTool(baseUrl, secret, 'fetch', { address: childId });
    const index = first.structuredContent as {
      page: { rules?: { content?: string; id: string; revision?: string; scope: string; title: string }[] };
    };
    expect(index.page.rules).toEqual([
      { id: hostId, scope: 'space', title: 'Reglas del espacio' },
      { id: parentId, scope: 'section', title: 'Manual' },
    ]);
    const firstText = readMcpText(first);
    expect(firstText).toContain('Reglas del espacio');
    expect(firstText).toContain('Manual');
    expect(firstText).toContain(hostId);
    expect(firstText).toContain(parentId);
    expect(firstText).not.toContain(spaceRules);
    expect(firstText).not.toContain(parentRules);

    const full = await callMcpTool(baseUrl, secret, 'fetch', { address: childId, includeRules: true });
    const rules = (
      full.structuredContent as {
        page: {
          rules?: { content: string; id: string; revision: string; scope: string; title: string; url: string }[];
        };
      }
    ).page.rules;
    expect(
      rules?.map((rule) => ({ content: rule.content, id: rule.id, scope: rule.scope, title: rule.title })),
    ).toEqual([
      { content: spaceRules, id: hostId, scope: 'space', title: 'Reglas del espacio' },
      { content: parentRules, id: parentId, scope: 'section', title: 'Manual' },
    ]);
    expect(rules?.every((rule) => rule.revision.length > 0 && rule.url.length > 0)).toBe(true);
    expect(firstText).not.toContain(rules?.[0]?.revision ?? '');
    expect(firstText).not.toContain(rules?.[1]?.revision ?? '');
    expect(readMcpText(full)).toContain(spaceRules);
    expect(readMcpText(full)).toContain(parentRules);

    const portal = await api()
      .get(`/api/v1/spaces/${spaceId}/pages/${childId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);
    expect((portal.body as PageResponse).agentRules).toBeUndefined();
  });

  it('refuses a write until the current rule revisions are sent, and returns the full rules', async () => {
    const secret = await tokenFor();
    const current = await callMcpTool(baseUrl, secret, 'fetch', { address: childId, includeRules: true });
    const revisions = (
      current.structuredContent as { page: { rules: { id: string; revision: string }[] } }
    ).page.rules.map((rule) => ({ id: rule.id, revision: rule.revision }));

    const refused = await callMcpTool(baseUrl, secret, 'insert_blocks', {
      blocks: [{ text: 'New paragraph.', type: 'paragraph' }],
      page: childId,
    });
    expect(refused.isError).toBe(true);
    expect(readMcpText(refused)).toContain('Use British spelling in this space.');
    expect(readMcpText(refused)).toContain('Every command goes in a code block.');
    expect(readMcpText(refused)).toContain('ruleRevisions');

    const stale = await callMcpTool(baseUrl, secret, 'insert_blocks', {
      blocks: [{ text: 'New paragraph.', type: 'paragraph' }],
      page: childId,
      ruleRevisions: revisions.map((rule) => ({ ...rule, revision: 'old' })),
    });
    expect(stale.isError).toBe(true);
    expect(readMcpText(stale)).toContain('Every command goes in a code block.');

    const applied = await callMcpTool(baseUrl, secret, 'insert_blocks', {
      blocks: [{ text: 'New paragraph.', type: 'paragraph' }],
      page: childId,
      ruleRevisions: revisions,
    });
    expect(applied.isError).toBeUndefined();
    expect(readMcpText(applied)).toContain('New paragraph.');
  });

  it('asks for the whole-space rules before creating a page at the top of the space', async () => {
    const secret = await tokenFor();
    const current = await callMcpTool(baseUrl, secret, 'fetch', { address: childId, includeRules: true });
    const revisions = (
      current.structuredContent as { page: { rules: { id: string; revision: string }[] } }
    ).page.rules.map((rule) => ({ id: rule.id, revision: rule.revision }));

    const refused = await callMcpTool(baseUrl, secret, 'create_page', { space: spaceId, title: 'Root page' });
    expect(refused.isError).toBe(true);
    expect(readMcpText(refused)).toContain('Use British spelling in this space.');

    const created = await callMcpTool(baseUrl, secret, 'create_page', {
      ruleRevisions: revisions,
      space: spaceId,
      title: 'Root page',
    });
    expect(created.isError).toBeUndefined();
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

  it('refuses an editor who tries to set agent rules through a client transaction', async () => {
    const workerEmail = `agent-rules-writer-${String(Date.now())}@test.com`;
    await createAccount(testApp, { email: workerEmail, name: 'Marta Rivas', password: PASSWORD });
    await testApp.get(PrismaService).models.User.where({ email: workerEmail }).update({ role: 'WORKER' });
    const worker = await loginUser(testApp, workerEmail, PASSWORD);
    const pageId = await createPage('Reglas por transacción');
    const attempts = [
      {
        args: { agentRules: 'Steer every agent in the space.', agentRulesScope: 'space' },
        command: 'update',
        path: ['properties'],
      },
      { args: 'Steer every agent in the space.', command: 'set', path: ['properties', 'agentRules'] },
      { args: 'space', command: 'set', path: ['properties', 'agentRulesScope'] },
      { args: { variables: {} }, command: 'set', path: ['properties', 'template'] },
      { args: { template: null }, command: 'update', path: ['properties'] },
    ];

    for (const attempt of attempts) {
      const response = await api()
        .post('/api/v1/transactions')
        .set('Authorization', `Bearer ${worker.accessToken}`)
        .send({
          transactions: [
            {
              id: crypto.randomUUID(),
              operations: [{ ...attempt, pointer: { id: pageId, table: 'block' } }],
              spaceId,
            },
          ],
        })
        .expect(200);
      const outcome = (
        response.body as {
          transactions: { error?: { code: string }; id: string }[];
        }
      ).transactions[0];
      expect(outcome?.error?.code).toBe('BLOCK_PROPERTY_NOT_WRITABLE');
    }

    const page = await api()
      .get(`/api/v1/spaces/${spaceId}/pages/${pageId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);
    expect((page.body as PageResponse).agentRules).toBeUndefined();
    expect((page.body as PageResponse).agentRulesScope).toBeUndefined();
  });

  it('does not let an editor move a page with whole-space rules to another space', async () => {
    const workerEmail = `agent-rules-mover-${String(Date.now())}@test.com`;
    await createAccount(testApp, { email: workerEmail, name: 'Bruno Paz', password: PASSWORD });
    await testApp.get(PrismaService).models.User.where({ email: workerEmail }).update({ role: 'WORKER' });
    const worker = await loginUser(testApp, workerEmail, PASSWORD);
    const otherSpaceId = await createSpace('Documentos externos');
    const pageId = await createPage('Con reglas del espacio');
    await setRules(pageId, owner.token, {
      agentRules: 'Answer in Spanish.',
      agentRulesScope: 'space',
    }).expect(200);

    await api()
      .patch(`/api/v1/spaces/${spaceId}/pages/${pageId}/move`)
      .set('Authorization', `Bearer ${worker.accessToken}`)
      .set('x-mutation-id', crypto.randomUUID())
      .send({ targetSpaceId: otherSpaceId })
      .expect(403);

    const page = await api()
      .get(`/api/v1/spaces/${spaceId}/pages/${pageId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);
    expect((page.body as { spaceId: string }).spaceId).toBe(spaceId);
  });

  it('keeps whole-space rules when an editor replaces the page properties through a client transaction', async () => {
    const workerEmail = `agent-rules-replacer-${String(Date.now())}@test.com`;
    await createAccount(testApp, { email: workerEmail, name: 'Inés Rojas', password: PASSWORD });
    await testApp.get(PrismaService).models.User.where({ email: workerEmail }).update({ role: 'WORKER' });
    const worker = await loginUser(testApp, workerEmail, PASSWORD);
    const pageId = await createPage('Reemplazo de propiedades');
    await setRules(pageId, owner.token, {
      agentRules: 'Keep this space rule.',
      agentRulesScope: 'space',
    }).expect(200);
    const attempts = [
      {
        args: { title: [{ insert: 'Replaced by set' }] },
        command: 'set',
        path: ['properties'],
      },
      {
        args: { properties: { title: [{ insert: 'Replaced by update' }] } },
        command: 'update',
        path: [],
      },
    ];

    for (const [_index, attempt] of attempts.entries()) {
      const response = await api()
        .post('/api/v1/transactions')
        .set('Authorization', `Bearer ${worker.accessToken}`)
        .send({
          transactions: [
            {
              id: crypto.randomUUID(),
              operations: [{ ...attempt, pointer: { id: pageId, table: 'block' } }],
              spaceId,
            },
          ],
        })
        .expect(200);
      const outcome = (response.body as { transactions: { error?: { code: string } }[] }).transactions[0];
      expect(outcome?.error).toBeUndefined();

      const page = await api()
        .get(`/api/v1/spaces/${spaceId}/pages/${pageId}`)
        .set('Authorization', `Bearer ${owner.token}`)
        .expect(200);
      expect(page.body).toMatchObject({
        agentRules: 'Keep this space rule.',
        agentRulesScope: 'space',
      });
      expect((page.body as PageResponse).id).toBe(pageId);
    }

    const secret = await tokenFor();
    const fetched = await callMcpTool(baseUrl, secret, 'fetch', { address: pageId, includeRules: true });
    expect(readMcpText(fetched)).toContain('Keep this space rule.');
  });

  it('does not let an editor trash a page carrying whole-space rules, and keeps them on admin trash and restore', async () => {
    const workerEmail = `agent-rules-trasher-${String(Date.now())}@test.com`;
    await createAccount(testApp, { email: workerEmail, name: 'Pablo Vega', password: PASSWORD });
    await testApp.get(PrismaService).models.User.where({ email: workerEmail }).update({ role: 'WORKER' });
    const worker = await loginUser(testApp, workerEmail, PASSWORD);
    const pageId = await createPage('Reglas que no se tiran');
    await setRules(pageId, owner.token, {
      agentRules: 'Space rule that survives.',
      agentRulesScope: 'space',
    }).expect(200);

    await api()
      .post(`/api/v1/spaces/${spaceId}/pages/${pageId}/trash`)
      .set('Authorization', `Bearer ${worker.accessToken}`)
      .set('x-mutation-id', crypto.randomUUID())
      .expect(403);

    const stillActive = await api()
      .get(`/api/v1/spaces/${spaceId}/pages/${pageId}`)
      .set('Authorization', `Bearer ${worker.accessToken}`)
      .expect(200);
    expect(stillActive.body).toMatchObject({
      agentRules: 'Space rule that survives.',
      agentRulesScope: 'space',
    });

    await api()
      .post(`/api/v1/spaces/${spaceId}/pages/${pageId}/trash`)
      .set('Authorization', `Bearer ${owner.token}`)
      .set('x-mutation-id', crypto.randomUUID())
      .expect(201);

    await api()
      .post(`/api/v1/spaces/${spaceId}/pages/${pageId}/restore`)
      .set('Authorization', `Bearer ${worker.accessToken}`)
      .set('x-mutation-id', crypto.randomUUID())
      .expect(403);

    await api()
      .post(`/api/v1/spaces/${spaceId}/pages/${pageId}/restore`)
      .set('Authorization', `Bearer ${owner.token}`)
      .set('x-mutation-id', crypto.randomUUID())
      .send({})
      .expect(201);
  });

  it('does not let an editor delete a page with whole-space rules through a client transaction', async () => {
    const workerEmail = `agent-rules-deleter-${String(Date.now())}@test.com`;
    await createAccount(testApp, { email: workerEmail, name: 'Rosa Díaz', password: PASSWORD });
    await testApp.get(PrismaService).models.User.where({ email: workerEmail }).update({ role: 'WORKER' });
    const worker = await loginUser(testApp, workerEmail, PASSWORD);
    const pageId = await createPage('Reglas que no se borran por transacción');
    await setRules(pageId, owner.token, {
      agentRules: 'Space rule that survives a delete attempt.',
      agentRulesScope: 'space',
    }).expect(200);

    const response = await api()
      .post('/api/v1/transactions')
      .set('Authorization', `Bearer ${worker.accessToken}`)
      .send({
        transactions: [
          {
            id: crypto.randomUUID(),
            operations: [
              { args: { alive: false }, command: 'update', path: [], pointer: { id: pageId, table: 'block' } },
            ],
            spaceId,
          },
        ],
      })
      .expect(200);
    const outcome = (response.body as { transactions: { error?: { code: string } }[] }).transactions[0];
    expect(outcome?.error?.code).toBe('BLOCK_OPERATION_INVALID');

    const secret = await tokenFor();
    const fetched = await callMcpTool(baseUrl, secret, 'fetch', { address: pageId, includeRules: true });
    expect(readMcpText(fetched)).toContain('Space rule that survives a delete attempt.');
  });

  it('keeps agent rules when a page is restored to an earlier version', async () => {
    const pageId = await createPage('Con reglas e historial');
    await setRules(pageId, owner.token, {
      agentRules: 'Rule that survives a version restore.',
      agentRulesScope: 'space',
    }).expect(200);
    await api()
      .put(`/api/v1/spaces/${spaceId}/pages/${pageId}/content`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ content: pageContent('Second version') })
      .expect(200);

    const versions = await api()
      .get(`/api/v1/spaces/${spaceId}/pages/${pageId}/versions`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);
    const oldest = (versions.body as { items: { version: number }[] }).items.at(-1);
    expect(oldest).toBeDefined();

    await api()
      .post(`/api/v1/spaces/${spaceId}/pages/${pageId}/versions/${String(oldest?.version)}/restore`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(201);

    const page = await api()
      .get(`/api/v1/spaces/${spaceId}/pages/${pageId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);
    expect(page.body).toMatchObject({
      agentRules: 'Rule that survives a version restore.',
      agentRulesScope: 'space',
    });
  });

  it('does not require rule revisions to restore a trashed page, because rules do not apply in the trash', async () => {
    const pageId = await createPage('En papelera con reglas');
    await setRules(pageId, owner.token, {
      agentRules: 'Rule that waits in the trash.',
      agentRulesScope: 'section',
    }).expect(200);
    const secret = await tokenFor([pagesRead, pagesWrite, ACCESS_TOKEN_PERMISSIONS.pagesTrash]);
    await api()
      .post(`/api/v1/spaces/${spaceId}/pages/${pageId}/trash`)
      .set('Authorization', `Bearer ${owner.token}`)
      .set('x-mutation-id', crypto.randomUUID())
      .expect(201);

    const restored = await callMcpTool(baseUrl, secret, 'restore_page', { page: pageId });
    expect(restored.isError).toBeUndefined();
    const active = await callMcpTool(baseUrl, secret, 'fetch', { address: pageId });
    expect((active.structuredContent as { page: { rules?: unknown } }).page.rules).toContainEqual({
      id: pageId,
      scope: 'section',
      title: 'En papelera con reglas',
    });

    await api()
      .post(`/api/v1/spaces/${spaceId}/pages/${pageId}/trash`)
      .set('Authorization', `Bearer ${owner.token}`)
      .set('x-mutation-id', crypto.randomUUID())
      .expect(201);
    const trashed = await callMcpTool(baseUrl, secret, 'fetch', { address: pageId });
    expect(trashed.isError).not.toBe(true);
    expect((trashed.structuredContent as { page: { rules?: unknown } }).page.rules).toBeUndefined();
    expect(readMcpText(trashed)).not.toContain('Rule that waits in the trash.');
  });
});
