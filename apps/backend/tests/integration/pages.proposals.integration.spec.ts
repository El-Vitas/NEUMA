import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { randomUUID } from 'node:crypto';
import { SpaceVisibility } from '@neuma/db';
import type { PageContent, PageProposal } from '@neuma/shared';
import request from 'supertest';
import { PrismaService } from '@/prisma/prisma.service';
import { createAccount, loginUser } from '../helpers/auth.helper';
import { bootstrapTestApp, type TestApp } from '../helpers/test-app.helper';

const PASSWORD = 'plainPassword123';

const paragraph = (id: string, text: string) => ({
  attrs: { id },
  content: [{ text, type: 'text' as const }],
  type: 'paragraph' as const,
});

const document = (...content: PageContent['content']): PageContent => ({ content, schemaVersion: 1, type: 'doc' });

interface Person {
  readonly id: string;
  readonly token: string;
}

interface Page {
  readonly id: string;
  readonly first: string;
  readonly second: string;
}

describe('Page proposals (Integration)', () => {
  let testApp: TestApp;
  let spaceId = '';
  let pages = 0;
  const people: Record<'admin' | 'author' | 'first' | 'second' | 'writer', Person> = {
    admin: { id: '', token: '' },
    author: { id: '', token: '' },
    first: { id: '', token: '' },
    second: { id: '', token: '' },
    writer: { id: '', token: '' },
  };

  const api = () => request(testApp.getServer());
  const bearer = (person: Person): [string, string] => ['Authorization', `Bearer ${person.token}`];

  const signIn = async (prefix: string, role: 'ADMIN' | 'WORKER'): Promise<Person> => {
    const email = `${prefix}-${String(Date.now())}@test.com`;
    await createAccount(testApp, { email, name: prefix, password: PASSWORD });
    const { User } = testApp.get(PrismaService).models;
    await User.where({ email }).updateFirst({ role });
    const user = await User.select('id').where({ email }).first();
    return { id: user?.id ?? '', token: (await loginUser(testApp, email, PASSWORD)).accessToken };
  };

  const createPage = async (): Promise<Page> => {
    pages += 1;
    const first = `first-${String(pages)}-${String(Date.now())}`;
    const second = `second-${String(pages)}-${String(Date.now())}`;
    const response = await api()
      .post(`/api/v1/spaces/${spaceId}/pages`)
      .set(...bearer(people.author))
      .send({
        content: document(paragraph(first, 'One'), paragraph(second, 'Two')),
        parentId: null,
        title: 'Rules',
      })
      .expect(201);
    return { first, id: (response.body as { id: string }).id, second };
  };

  const readPage = async (pageId: string) => {
    const response = await api()
      .get(`/api/v1/spaces/${spaceId}/pages/${pageId}`)
      .set(...bearer(people.admin))
      .expect(200);
    return response.body as { content: PageContent; title: string; verifiedAt: null | string };
  };

  const readTexts = async (pageId: string): Promise<string> => JSON.stringify((await readPage(pageId)).content);

  const proposals = (pageId: string) => `/api/v1/pages/${pageId}/proposals`;

  const propose = async (page: Page, body: object, person: Person = people.writer): Promise<PageProposal> => {
    const response = await api()
      .post(proposals(page.id))
      .set(...bearer(person))
      .send(body)
      .expect(201);
    return response.body as PageProposal;
  };

  const read = async (pageId: string, proposalId: string, person: Person = people.writer): Promise<PageProposal> => {
    const response = await api()
      .get(`${proposals(pageId)}/${proposalId}`)
      .set(...bearer(person))
      .expect(200);
    return response.body as PageProposal;
  };

  const act = (pageId: string, proposalId: string, action: string, person: Person, body: object = {}) =>
    api()
      .post(`${proposals(pageId)}/${proposalId}/${action}`)
      .set(...bearer(person))
      .send(body);

  const send = async (pageId: string, proposal: PageProposal): Promise<PageProposal> => {
    const response = await act(pageId, proposal.id, 'send', people.writer).expect(201);
    return response.body as PageProposal;
  };

  const answer = (pageId: string, proposal: PageProposal, person: Person, decision: string, comment = '') =>
    act(pageId, proposal.id, 'decision', person, { comment, decision, revision: proposal.revision });

  const approveBoth = async (pageId: string, proposal: PageProposal): Promise<void> => {
    await answer(pageId, proposal, people.first, 'APPROVED').expect(201);
    await answer(pageId, proposal, people.second, 'APPROVED').expect(201);
  };

  const askApprovers = (pageId: string) =>
    api()
      .put(`/api/v1/pages/${pageId}/review/approvers`)
      .set(...bearer(people.admin))
      .send({ approverIds: [people.first.id, people.second.id] })
      .expect(200);

  const sentProposal = async (): Promise<{ page: Page; proposal: PageProposal }> => {
    const page = await createPage();
    await askApprovers(page.id);
    const draft = await propose(page, {
      content: document(paragraph(page.first, 'One, proposed'), paragraph(page.second, 'Two')),
      label: 'Clearer',
      reason: 'It was vague',
    });
    return { page, proposal: await send(page.id, draft) };
  };

  beforeAll(async () => {
    testApp = await bootstrapTestApp();
    people.admin = await signIn('proposal-admin', 'ADMIN');
    for (const name of ['author', 'first', 'second', 'writer'] as const) {
      people[name] = await signIn(`proposal-${name}`, 'WORKER');
    }
    const space = await api()
      .post('/api/v1/spaces')
      .set(...bearer(people.admin))
      .send({ name: 'Proposals', slug: `proposals-${String(Date.now())}`, visibility: SpaceVisibility.PUBLIC_INTERNAL })
      .expect(201);
    spaceId = (space.body as { id: string }).id;
    // Workspace membership starts with a person's first request.
    for (const person of Object.values(people)) {
      await api()
        .get('/api/v1/spaces')
        .set(...bearer(person))
        .expect(200);
    }
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('keeps a draft away from the page and from everybody but its author', async () => {
    const page = await createPage();

    const draft = await propose(page, { content: document(paragraph(page.first, 'Changed')) });

    expect(draft.status).toBe('DRAFT');
    expect(draft.changes.map(({ blockId, kind }) => [blockId, kind])).toEqual([
      [page.first, 'changed'],
      [page.second, 'removed'],
    ]);
    expect(await readTexts(page.id)).not.toContain('Changed');
    await api()
      .get(`${proposals(page.id)}/${draft.id}`)
      .set(...bearer(people.first))
      .expect(404);
    const listed = await api()
      .get(proposals(page.id))
      .set(...bearer(people.first))
      .expect(200);
    expect(listed.body).toEqual([]);
  });

  it('keeps writing in the same draft, and drops it when the author abandons it', async () => {
    const page = await createPage();
    const draft = await propose(page, { title: 'New rules' });

    const again = await propose(page, { reason: 'Because' });

    expect(again.id).toBe(draft.id);
    expect(again).toMatchObject({ reason: 'Because', title: { after: 'New rules', before: 'Rules' } });
    await api()
      .delete(`${proposals(page.id)}/${draft.id}`)
      .set(...bearer(people.writer))
      .expect(204);
    await api()
      .get(`${proposals(page.id)}/${draft.id}`)
      .set(...bearer(people.writer))
      .expect(404);
  });

  it('needs every approver before it goes in, all at once and keeping the seal', async () => {
    const { page, proposal } = await sentProposal();
    expect(proposal.waitingFor.map(({ userId }) => userId).toSorted()).toEqual(
      [people.first.id, people.second.id].toSorted(),
    );

    await answer(page.id, proposal, people.first, 'APPROVED').expect(201);
    await act(page.id, proposal.id, 'apply', people.writer, { revision: proposal.revision }).expect(409);
    await answer(page.id, proposal, people.second, 'APPROVED').expect(201);
    const applied = await act(page.id, proposal.id, 'apply', people.writer, { revision: proposal.revision }).expect(
      201,
    );

    expect((applied.body as PageProposal).status).toBe('APPLIED');
    expect(await readTexts(page.id)).toContain('One, proposed');
    const versions = await testApp.get(PrismaService).models.PageVersion.where({ pageId: page.id }).all();
    expect(versions.map((version) => version.proposalId)).toContain(proposal.id);
    await answer(page.id, proposal, people.first, 'REJECTED', 'Late').expect(409);
  });

  it('refuses an answer from the author, from somebody not asked, or to an earlier revision', async () => {
    const { page, proposal } = await sentProposal();

    await answer(page.id, proposal, people.writer, 'APPROVED').expect(403);
    await answer(page.id, proposal, people.admin, 'APPROVED').expect(403);
    await api()
      .patch(`${proposals(page.id)}/${proposal.id}`)
      .set(...bearer(people.writer))
      .send({ title: 'Other' })
      .expect(200);
    await answer(page.id, proposal, people.first, 'APPROVED').expect(409);
  });

  it('asks why when rejecting or requesting changes, and keeps the earlier answers after resending', async () => {
    const { page, proposal } = await sentProposal();

    await answer(page.id, proposal, people.first, 'CHANGES_REQUESTED').expect(400);
    await answer(page.id, proposal, people.first, 'CHANGES_REQUESTED', 'Say who').expect(201);
    expect((await read(page.id, proposal.id)).status).toBe('CHANGES_REQUESTED');
    await api()
      .patch(`${proposals(page.id)}/${proposal.id}`)
      .set(...bearer(people.writer))
      .send({ content: document(paragraph(page.first, 'One, by the team'), paragraph(page.second, 'Two')) })
      .expect(200);
    const resent = await send(page.id, proposal);

    expect(resent.status).toBe('OPEN');
    expect(resent.answers).toEqual([expect.objectContaining({ comment: 'Say who', isCurrent: false })]);
    await answer(page.id, resent, people.second, 'REJECTED', 'Not now').expect(201);
    expect((await read(page.id, proposal.id)).status).toBe('REJECTED');
    expect(await readTexts(page.id)).not.toContain('by the team');
  });

  it('keeps a thread of comments on a block', async () => {
    const { page, proposal } = await sentProposal();

    const first = await act(page.id, proposal.id, 'comments', people.first, {
      blockId: page.first,
      body: 'Why?',
    }).expect(201);
    const [asked] = (first.body as PageProposal).comments;
    await act(page.id, proposal.id, 'comments', people.writer, { body: 'Because', parentId: asked?.id }).expect(201);

    expect((await read(page.id, proposal.id)).comments).toEqual([
      expect.objectContaining({ blockId: page.first, body: 'Why?', parentId: null }),
      expect.objectContaining({ body: 'Because', parentId: asked?.id }),
    ]);
  });

  it('does not apply over a block somebody else changed, and can be redone on the page as it is', async () => {
    const { page, proposal } = await sentProposal();
    const other = await send(
      page.id,
      await propose(page, { content: document(paragraph(page.first, 'Other'), paragraph(page.second, 'Two')) }),
    );
    await approveBoth(page.id, other);
    await act(page.id, other.id, 'apply', people.writer, { revision: other.revision }).expect(201);
    await approveBoth(page.id, proposal);

    const stale = await read(page.id, proposal.id);
    expect(stale.conflicts).toEqual([page.first]);
    expect(stale.canApply).toBe(false);
    await act(page.id, proposal.id, 'apply', people.writer, { revision: proposal.revision }).expect(409);
    const rebased = await act(page.id, proposal.id, 'rebase', people.writer).expect(201);

    expect(rebased.body as PageProposal).toMatchObject({ conflicts: [], revision: proposal.revision + 1 });
    expect((rebased.body as PageProposal).changes).toHaveLength((stale.changes as readonly unknown[]).length);
  });

  it('sends a page to the trash only through the approvers', async () => {
    const page = await createPage();
    await askApprovers(page.id);
    const proposal = await send(page.id, await propose(page, { trashes: true }));
    await approveBoth(page.id, proposal);

    await act(page.id, proposal.id, 'apply', people.writer, { revision: proposal.revision }).expect(201);

    const trashed = await api()
      .get(`/api/v1/spaces/${spaceId}/pages/${page.id}`)
      .set(...bearer(people.writer))
      .expect(200);
    expect(trashed.body).toMatchObject({ lifecycle: 'TRASHED' });
  });

  const protect = async (pageId: string): Promise<void> => {
    await askApprovers(pageId);
    for (const approver of [people.first, people.second]) {
      const review = await api()
        .get(`/api/v1/pages/${pageId}/review`)
        .set(...bearer(approver))
        .expect(200);
      await api()
        .post(`/api/v1/pages/${pageId}/review/decision`)
        .set(...bearer(approver))
        .send({ accepted: true, revision: (review.body as { revision: string }).revision })
        .expect(201);
    }
  };

  const pagePath = (pageId: string) => `/api/v1/spaces/${spaceId}/pages/${pageId}`;

  it('refuses direct changes to a protected page, and takes the ones its approvers accept', async () => {
    const page = await createPage();
    await protect(page.id);

    const renamed = await api()
      .patch(`${pagePath(page.id)}/title`)
      .set(...bearer(people.author))
      .send({ title: 'Direct' })
      .expect(409);
    await api()
      .delete(pagePath(page.id))
      .set(...bearer(people.admin))
      .expect(409);
    await api()
      .patch(`${pagePath(page.id)}/icon`)
      .set(...bearer(people.author))
      .send({ icon: { kind: 'emoji', value: '🔒' } })
      .expect(200);

    expect(JSON.stringify(renamed.body)).toContain('PAGE_UNDER_REVIEW');
    const proposal = await send(page.id, await propose(page, { title: 'Agreed' }));
    await approveBoth(page.id, proposal);
    await act(page.id, proposal.id, 'apply', people.writer, { revision: proposal.revision }).expect(201);
    expect((await readPage(page.id)).title).toBe('Agreed');
  });

  it('sends a protected page to the trash once its approvers accept it', async () => {
    const page = await createPage();
    await protect(page.id);
    const proposal = await send(page.id, await propose(page, { trashes: true }));
    await approveBoth(page.id, proposal);

    await act(page.id, proposal.id, 'apply', people.writer, { revision: proposal.revision }).expect(201);
  });

  it('keeps one draft when the same person starts it twice at once', async () => {
    const page = await createPage();

    await Promise.all([propose(page, { label: 'First' }), propose(page, { label: 'Second' })]);

    const listed = await api()
      .get(proposals(page.id))
      .set(...bearer(people.writer))
      .expect(200);
    expect(listed.body).toHaveLength(1);
  });

  it('does not put its name on an earlier version when applying changes no text', async () => {
    const page = await createPage();
    await askApprovers(page.id);
    const proposal = await send(page.id, await propose(page, { label: 'Nothing changes' }));
    await approveBoth(page.id, proposal);

    await act(page.id, proposal.id, 'apply', people.writer, { revision: proposal.revision }).expect(201);

    const versions = await api()
      .get(`${pagePath(page.id)}/versions`)
      .set(...bearer(people.writer))
      .expect(200);
    expect(JSON.stringify(versions.body)).not.toContain('Nothing changes');
  });

  it('does not let a subpage leave a protected page for the root of another space', async () => {
    const parent = await createPage();
    const child = await api()
      .post(`/api/v1/spaces/${spaceId}/pages`)
      .set(...bearer(people.author))
      .send({
        content: document(paragraph(`leaving-${String(Date.now())}`, 'Below')),
        parentId: parent.id,
        title: 'Leaving',
      })
      .expect(201);
    await protect(parent.id);
    const other = await api()
      .post('/api/v1/spaces')
      .set(...bearer(people.admin))
      .send({ name: 'Away', slug: `away-${String(Date.now())}`, visibility: SpaceVisibility.PUBLIC_INTERNAL })
      .expect(201);

    await api()
      .patch(`${pagePath((child.body as { id: string }).id)}/move`)
      .set(...bearer(people.admin))
      .set('x-mutation-id', randomUUID())
      .send({ targetSpaceId: (other.body as { id: string }).id })
      .expect(409);
  });

  const upload = async (person: Person, pageId: string): Promise<string> => {
    const response = await api()
      .post('/api/v1/files')
      .query({ pageId })
      .set(...bearer(person))
      .attach('file', Buffer.from('attachment contents'), 'attachment.txt')
      .expect(201);
    return (response.body as { id: string }).id;
  };

  const createFilesRow = async (): Promise<string> => {
    const collection = await createPage();
    await api()
      .post(`${pagePath(collection.id)}/schema`)
      .set(...bearer(people.admin))
      .send({
        properties: [
          { key: 'title', label: 'Title', options: null, required: true, type: 'TITLE' },
          { key: 'docs', label: 'Docs', options: null, required: false, type: 'FILES' },
        ],
        views: [],
      })
      .expect(201);
    const row = await api()
      .post(`/api/v1/spaces/${spaceId}/pages`)
      .set(...bearer(people.author))
      .send({
        content: document(paragraph(`row-${String(Date.now())}`, 'Row body')),
        parentId: collection.id,
        title: 'Row',
      })
      .expect(201);
    return (row.body as { id: string }).id;
  };

  const approvedFiles = async (rowId: string, fileId: string): Promise<PageProposal> => {
    await askApprovers(rowId);
    const draft = await api()
      .post(proposals(rowId))
      .set(...bearer(people.writer))
      .send({ label: 'Attach', reason: 'It was missing', values: { docs: [fileId] } })
      .expect(201);
    const sent = await send(rowId, draft.body as PageProposal);
    await approveBoth(rowId, sent);
    return sent;
  };

  it('takes the files of the author of a proposal, whoever applies it', async () => {
    const elsewhere = await createPage();
    const rowId = await createFilesRow();
    const fileId = await upload(people.writer, elsewhere.id);
    const proposal = await approvedFiles(rowId, fileId);

    await act(rowId, proposal.id, 'apply', people.admin, { revision: proposal.revision }).expect(201);
  });

  it('does not let a proposal attach a file of whoever applies it', async () => {
    const elsewhere = await createPage();
    const rowId = await createFilesRow();
    const fileId = await upload(people.admin, elsewhere.id);
    const proposal = await approvedFiles(rowId, fileId);

    await act(rowId, proposal.id, 'apply', people.admin, { revision: proposal.revision }).expect(400);
  });

  it('keeps a branch that holds a protected page out of the trash and in its space', async () => {
    const parent = await createPage();
    const child = await api()
      .post(`/api/v1/spaces/${spaceId}/pages`)
      .set(...bearer(people.author))
      .send({
        content: document(paragraph(`child-${String(Date.now())}`, 'Below')),
        parentId: parent.id,
        title: 'Child',
      })
      .expect(201);
    await protect((child.body as { id: string }).id);
    const other = await api()
      .post('/api/v1/spaces')
      .set(...bearer(people.admin))
      .send({ name: 'Other', slug: `other-${String(Date.now())}`, visibility: SpaceVisibility.PUBLIC_INTERNAL })
      .expect(201);

    await api()
      .delete(pagePath(parent.id))
      .set(...bearer(people.admin))
      .expect(409);
    await api()
      .patch(`${pagePath(parent.id)}/move`)
      .set(...bearer(people.admin))
      .set('x-mutation-id', randomUUID())
      .send({ targetSpaceId: (other.body as { id: string }).id })
      .expect(409);
  });
});
