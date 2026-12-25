import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { randomUUID } from 'node:crypto';
import { SpaceVisibility } from '@neuma/db';
import { ACCESS_TOKEN_PERMISSIONS, type AccessTokenPermission } from '@neuma/shared';
import request from 'supertest';
import { PrismaService } from '@/prisma/prisma.service';
import { createAccount, loginUser } from '../helpers/auth.helper';
import { callMcpTool, listenForMcp, readMcpText } from '../helpers/mcp.helper';
import { bootstrapTestApp, type TestApp } from '../helpers/test-app.helper';

const PASSWORD = 'plainPassword123';
const { pagesApprove, pagesManage, pagesRead, pagesWrite } = ACCESS_TOKEN_PERMISSIONS;

interface ReviewsOutput {
  readonly history?: readonly { actor: string; kind: string }[];
  readonly notices: boolean;
  readonly pending: readonly { kind: string; page: string; title: string }[];
}

describe('Pending reviews through the MCP (Integration)', () => {
  let testApp: TestApp;
  let baseUrl: string;
  let spaceId = '';
  const manager = { id: '', token: '' };
  const approver = { id: '', token: '' };

  const api = () => request(testApp.getServer());

  const signIn = async (prefix: string, role: 'ADMIN' | 'WORKER', person: typeof manager): Promise<void> => {
    const email = `${prefix}-${String(Date.now())}@test.com`;
    await createAccount(testApp, { email, name: prefix, password: PASSWORD });
    const { User } = testApp.get(PrismaService).models;
    await User.where({ email }).updateFirst({ role });
    person.id = (await User.select('id').where({ email }).first())?.id ?? '';
    person.token = (await loginUser(testApp, email, PASSWORD)).accessToken;
    await api().get('/api/v1/spaces').set('Authorization', `Bearer ${person.token}`).expect(200);
  };

  const issueSecret = async (token: string, permissions: readonly AccessTokenPermission[]): Promise<string> => {
    const response = await api()
      .post('/api/v1/access-tokens')
      .set('Authorization', `Bearer ${token}`)
      .send({ access: { allSpaces: permissions, pages: [], spaces: [] }, name: `Inbox ${randomUUID()}` })
      .expect(201);
    return (response.body as { secret: string }).secret;
  };

  const askedPage = async (title: string): Promise<string> => {
    const created = await api()
      .post(`/api/v1/spaces/${spaceId}/pages`)
      .set('Authorization', `Bearer ${manager.token}`)
      .send({
        content: {
          content: [{ content: [{ text: 'Original text', type: 'text' }], type: 'paragraph' }],
          schemaVersion: 1,
          type: 'doc',
        },
        parentId: null,
        title,
      })
      .expect(201);
    const pageId = (created.body as { id: string }).id;
    await api()
      .put(`/api/v1/pages/${pageId}/review/approvers`)
      .set('Authorization', `Bearer ${manager.token}`)
      .send({ approverIds: [approver.id] })
      .expect(200);
    return pageId;
  };

  const reviews = async (secret: string, args: Record<string, unknown> = {}) => {
    const result = await callMcpTool(baseUrl, secret, 'list_reviews', args);
    return {
      isError: result.isError === true,
      output: result.structuredContent as ReviewsOutput,
      text: readMcpText(result),
    };
  };

  beforeAll(async () => {
    testApp = await bootstrapTestApp();
    baseUrl = await listenForMcp(testApp);
    await signIn('inbox-manager', 'ADMIN', manager);
    await signIn('inbox-approver', 'WORKER', approver);
    const space = await api()
      .post('/api/v1/spaces')
      .set('Authorization', `Bearer ${manager.token}`)
      .send({ name: 'Inbox', slug: `inbox-${String(Date.now())}`, visibility: SpaceVisibility.PUBLIC_INTERNAL })
      .expect(201);
    spaceId = (space.body as { id: string }).id;
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('lists what waits for the owner of the token, and the record of one page', async () => {
    const pageId = await askedPage('Waiting');
    const secret = await issueSecret(approver.token, [pagesRead]);

    const { output, text } = await reviews(secret);
    const { output: withHistory } = await reviews(secret, { page: pageId });

    expect(output.pending.map(({ kind, page, title }) => ({ kind, page, title }))).toContainEqual({
      kind: 'verification',
      page: pageId,
      title: 'Waiting',
    });
    expect(output.notices).toBe(true);
    expect(text).toContain('Waiting');
    expect(withHistory.history).toMatchObject([{ actor: 'inbox-manager', kind: 'APPROVERS_CHANGED' }]);
  });

  it('turns the notices off only for a token that may write or approve', async () => {
    const reading = await issueSecret(approver.token, [pagesRead]);
    const writing = await issueSecret(approver.token, [pagesRead, pagesWrite, pagesManage, pagesApprove]);

    expect((await reviews(reading, { notices: false })).isError).toBe(true);
    expect((await reviews(writing, { notices: false })).output.notices).toBe(false);
    expect((await reviews(writing)).output.notices).toBe(false);
    expect((await reviews(writing, { notices: true })).output.notices).toBe(true);
  });
});
