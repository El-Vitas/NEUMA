import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { SpaceVisibility } from '@neuma/db';
import { ACCESS_TOKEN_PERMISSIONS, type AccessTokenPermission } from '@neuma/shared';
import request from 'supertest';
import { PrismaService } from '@/prisma/prisma.service';
import { createAccount, loginUser } from '../helpers/auth.helper';
import { callMcpTool, listenForMcp, readMcpText } from '../helpers/mcp.helper';
import { bootstrapTestApp, type TestApp } from '../helpers/test-app.helper';

const PASSWORD = 'plainPassword123';
const { pagesApprove, pagesManage, pagesRead, pagesWrite } = ACCESS_TOKEN_PERMISSIONS;

interface ReviewOutput {
  readonly approvers: readonly { byAgent: boolean; decision: string; id: string }[];
  readonly isProtected: boolean;
  readonly revision: string;
  readonly status: string;
}

describe('Page approvers through the MCP (Integration)', () => {
  let testApp: TestApp;
  let baseUrl: string;
  let spaceId = '';
  const manager = { id: '', secret: '', token: '' };
  const approver = { id: '', secret: '', token: '' };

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
      .send({ access: { allSpaces: permissions, pages: [], spaces: [] }, name: 'Review test' })
      .expect(201);
    return (response.body as { secret: string }).secret;
  };

  const createPage = async (title: string): Promise<string> => {
    const response = await api()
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
    return (response.body as { id: string }).id;
  };

  const review = async (secret: string, args: Record<string, unknown>) => {
    const result = await callMcpTool(baseUrl, secret, 'review_page', args);
    return {
      isError: result.isError === true,
      output: result.structuredContent as ReviewOutput,
      text: readMcpText(result),
    };
  };

  beforeAll(async () => {
    testApp = await bootstrapTestApp();
    baseUrl = await listenForMcp(testApp);
    await signIn('mcp-review-manager', 'ADMIN', manager);
    await signIn('mcp-review-approver', 'ADMIN', approver);
    const space = await api()
      .post('/api/v1/spaces')
      .set('Authorization', `Bearer ${manager.token}`)
      .send({ name: 'Agents', slug: `agents-${String(Date.now())}`, visibility: SpaceVisibility.PUBLIC_INTERNAL })
      .expect(201);
    spaceId = (space.body as { id: string }).id;
    manager.secret = await issueSecret(manager.token, [pagesRead, pagesWrite, pagesManage]);
    approver.secret = await issueSecret(approver.token, [pagesRead, pagesWrite, pagesManage, pagesApprove]);
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('lets an agent choose approvers, read what is pending and accept what it read', async () => {
    const pageId = await createPage('Agent asks');

    const asked = await review(manager.secret, { approvers: [approver.id], page: pageId });
    const accepted = await review(approver.secret, {
      decision: 'accept',
      page: pageId,
      revision: asked.output.revision,
    });

    expect(asked.output).toMatchObject({ status: 'PENDING' });
    expect(accepted.output).toMatchObject({ approvers: [{ byAgent: true, decision: 'ACCEPTED' }], status: 'VERIFIED' });
  });

  it('needs the approving permission to decide, which managing pages does not give', async () => {
    const pageId = await createPage('No permission');
    const asked = await review(manager.secret, { approvers: [manager.id, approver.id], page: pageId });

    const decided = await review(manager.secret, {
      decision: 'accept',
      page: pageId,
      revision: asked.output.revision,
    });

    expect(asked.output.approvers.map((entry) => entry.decision)).toEqual(['PENDING', 'PENDING']);
    expect(decided.isError).toBe(true);
  });

  it('needs the approving permission to take approvers or the seal away', async () => {
    const pageId = await createPage('Take away');
    await review(manager.secret, { approvers: [approver.id], page: pageId });

    const removed = await review(manager.secret, { approvers: [], page: pageId });
    const unverified = await callMcpTool(baseUrl, manager.secret, 'update_page', { page: pageId, verified: false });
    const verified = await callMcpTool(baseUrl, manager.secret, 'update_page', { page: pageId, verified: true });
    const state = await review(manager.secret, { page: pageId });

    expect([removed.isError, unverified.isError, verified.isError]).toEqual([true, true, true]);
    expect(state.output.approvers).toHaveLength(1);
  });

  it('names who has to approve when a page is fetched', async () => {
    const pageId = await createPage('Fetched');
    await review(manager.secret, { approvers: [approver.id], page: pageId });

    const fetched = await callMcpTool(baseUrl, manager.secret, 'fetch', { address: pageId });

    expect(readMcpText(fetched)).toContain('Waiting for approval from mcp-review-approver');
  });
});
