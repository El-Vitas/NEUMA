import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { PageLifecycle, SpaceVisibility } from '@neuma/db';
import { ACCESS_TOKEN_PERMISSIONS, type AccessTokenPermission } from '@neuma/shared';
import request from 'supertest';
import { PrismaService } from '@/prisma/prisma.service';
import { createAccount, loginUser } from '../helpers/auth.helper';
import { callMcpTool, listenForMcp, readMcpText } from '../helpers/mcp.helper';
import { bootstrapTestApp, type TestApp } from '../helpers/test-app.helper';

const PASSWORD = 'plainPassword123';
const { pagesApprove, pagesRead, pagesWrite } = ACCESS_TOKEN_PERMISSIONS;

interface ProposalOutput {
  readonly proposal: {
    readonly byAgent: boolean;
    readonly changes: readonly { after: string; before: string; kind: string }[];
    readonly id: string;
    readonly revision: number;
    readonly status: string;
  };
}

describe('Page proposals through the MCP (Integration)', () => {
  let testApp: TestApp;
  let baseUrl: string;
  let spaceId = '';
  const writer = { id: '', secret: '', token: '' };
  const approver = { id: '', secret: '', token: '' };

  const api = () => request(testApp.getServer());

  const signIn = async (prefix: string, role: 'ADMIN' | 'WORKER', person: typeof writer): Promise<void> => {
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
      .send({ access: { allSpaces: permissions, pages: [], spaces: [] }, name: 'Proposal test' })
      .expect(201);
    return (response.body as { secret: string }).secret;
  };

  const createPage = async (): Promise<string> => {
    const response = await api()
      .post(`/api/v1/spaces/${spaceId}/pages`)
      .set('Authorization', `Bearer ${writer.token}`)
      .send({
        content: {
          content: [{ content: [{ text: 'Original text', type: 'text' }], type: 'paragraph' }],
          schemaVersion: 1,
          type: 'doc',
        },
        parentId: null,
        title: 'Rules',
      })
      .expect(201);
    return (response.body as { id: string }).id;
  };

  const propose = async (secret: string, args: Record<string, unknown>) => {
    const result = await callMcpTool(baseUrl, secret, 'propose_change', args);
    return {
      isError: result.isError === true,
      output: result.structuredContent as ProposalOutput,
      text: readMcpText(result),
    };
  };

  beforeAll(async () => {
    testApp = await bootstrapTestApp();
    baseUrl = await listenForMcp(testApp);
    await signIn('mcp-proposal-writer', 'ADMIN', writer);
    await signIn('mcp-proposal-approver', 'WORKER', approver);
    const space = await api()
      .post('/api/v1/spaces')
      .set('Authorization', `Bearer ${writer.token}`)
      .send({
        name: 'Mcp proposals',
        slug: `mcp-prop-${String(Date.now())}`,
        visibility: SpaceVisibility.PUBLIC_INTERNAL,
      })
      .expect(201);
    spaceId = (space.body as { id: string }).id;
    writer.secret = await issueSecret(writer.token, [pagesRead, pagesWrite]);
    approver.secret = await issueSecret(approver.token, [pagesRead, pagesApprove]);
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('does not let a token trash a page by proposing it without the permission to trash', async () => {
    const page = await createPage();

    const written = await propose(writer.secret, {
      action: 'write',
      label: 'Remove it',
      page,
      requestId: 'trash-write',
      trash: true,
    });

    expect(written.isError).toBe(true);
    const listed = await api()
      .get(`/api/v1/pages/${page}/proposals`)
      .set('Authorization', `Bearer ${writer.token}`)
      .expect(200);
    expect(listed.body).toEqual([]);
  });

  it('does not let that token apply a trash somebody else proposed for its owner', async () => {
    const page = await createPage();
    await api()
      .put(`/api/v1/pages/${page}/review/approvers`)
      .set('Authorization', `Bearer ${writer.token}`)
      .send({ approverIds: [approver.id] })
      .expect(200);
    const written = await api()
      .post(`/api/v1/pages/${page}/proposals`)
      .set('Authorization', `Bearer ${writer.token}`)
      .send({ label: 'Remove it', reason: '', trashes: true })
      .expect(201);
    const { id, revision } = written.body as { id: string; revision: number };
    await propose(writer.secret, { action: 'send', page, proposal: id });
    await propose(approver.secret, { action: 'answer', decision: 'APPROVED', page, proposal: id, revision });

    const applied = await propose(writer.secret, { action: 'apply', page, proposal: id, revision });

    expect(applied.isError).toBe(true);
    const stored = await testApp.get(PrismaService).models.Block.select('lifecycle').where({ id: page }).first();
    expect(stored?.lifecycle).toBe(PageLifecycle.ACTIVE);
  });

  it('tells an agent to propose when it writes a protected page directly', async () => {
    const page = await createPage();
    const review = await api()
      .put(`/api/v1/pages/${page}/review/approvers`)
      .set('Authorization', `Bearer ${writer.token}`)
      .send({ approverIds: [writer.id, approver.id] })
      .expect(200);
    const { revision } = review.body as { revision: string };
    for (const person of [writer, approver]) {
      await api()
        .post(`/api/v1/pages/${page}/review/decision`)
        .set('Authorization', `Bearer ${person.token}`)
        .send({ accepted: true, revision })
        .expect(201);
    }

    const renamed = await callMcpTool(baseUrl, writer.secret, 'update_page', { page, title: 'Changed' });

    expect(renamed.isError).toBe(true);
    expect(readMcpText(renamed)).toContain('propose_change');
  });

  it('proposes, sends, is approved by another agent and goes on the page', async () => {
    const page = await createPage();
    await api()
      .put(`/api/v1/pages/${page}/review/approvers`)
      .set('Authorization', `Bearer ${writer.token}`)
      .send({ approverIds: [approver.id] })
      .expect(200);

    const written = await propose(writer.secret, {
      action: 'write',
      insert: { blocks: [{ text: 'Proposed line', type: 'paragraph' }] },
      label: 'One more line',
      page,
      requestId: 'write-1',
    });
    expect(written.text).toContain('This is proposed text');
    expect(written.output.proposal).toMatchObject({ byAgent: true, status: 'DRAFT' });
    expect(written.output.proposal.changes.map(({ before, kind }) => [before, kind])).toEqual([['', 'added']]);
    expect(written.output.proposal.changes[0]?.after).toContain('Proposed line');
    const { id, revision } = written.output.proposal;
    await propose(writer.secret, { action: 'send', page, proposal: id });

    const own = await propose(writer.secret, { action: 'answer', decision: 'APPROVED', page, proposal: id, revision });
    const answered = await propose(approver.secret, {
      action: 'answer',
      decision: 'APPROVED',
      page,
      proposal: id,
      revision,
    });
    const applied = await propose(writer.secret, { action: 'apply', page, proposal: id, revision });

    expect(own.isError).toBe(true);
    expect(answered.isError).toBe(false);
    expect(applied.output.proposal.status).toBe('APPLIED');
    const fetched = await callMcpTool(baseUrl, writer.secret, 'fetch', { address: page });
    expect(readMcpText(fetched)).toContain('Proposed line');
  });
});
