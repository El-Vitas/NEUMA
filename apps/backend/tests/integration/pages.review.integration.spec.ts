import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { SpaceVisibility } from '@neuma/db';
import type { PageContent } from '@neuma/shared';
import request from 'supertest';
import { PrismaService } from '@/prisma/prisma.service';
import { createAccount, loginUser } from '../helpers/auth.helper';
import { bootstrapTestApp, type TestApp } from '../helpers/test-app.helper';

const PASSWORD = 'plainPassword123';

const pageContent = (text: string): PageContent => ({
  content: [{ content: [{ text, type: 'text' }], type: 'paragraph' }],
  schemaVersion: 1,
  type: 'doc',
});

interface Person {
  readonly id: string;
  readonly token: string;
}

interface ReviewBody {
  readonly approvers: readonly { decision: string; userId: string }[];
  readonly isProtected: boolean;
  readonly revision: string;
  readonly status: string;
}

describe('Page approvers (Integration)', () => {
  let testApp: TestApp;
  let spaceId = '';
  const people: Record<'admin' | 'author' | 'first' | 'second', Person> = {
    admin: { id: '', token: '' },
    author: { id: '', token: '' },
    first: { id: '', token: '' },
    second: { id: '', token: '' },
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

  const createPage = async (title: string, author: Person = people.author): Promise<string> => {
    const response = await api()
      .post(`/api/v1/spaces/${spaceId}/pages`)
      .set(...bearer(author))
      .send({ content: pageContent('Original text'), parentId: null, title })
      .expect(201);
    return (response.body as { id: string }).id;
  };

  const readReview = async (pageId: string, person: Person = people.admin): Promise<ReviewBody> => {
    const response = await api()
      .get(`/api/v1/pages/${pageId}/review`)
      .set(...bearer(person))
      .expect(200);
    return response.body as ReviewBody;
  };

  const setApprovers = (pageId: string, person: Person, approvers: readonly Person[]) =>
    api()
      .put(`/api/v1/pages/${pageId}/review/approvers`)
      .set(...bearer(person))
      .send({ approverIds: approvers.map((approver) => approver.id) });

  const decide = (pageId: string, person: Person, isAccepted: boolean, revision: string) =>
    api()
      .post(`/api/v1/pages/${pageId}/review/decision`)
      .set(...bearer(person))
      .send({ accepted: isAccepted, revision });

  const verifyDirectly = (pageId: string, person: Person, isVerified: boolean) =>
    api()
      .patch(`/api/v1/spaces/${spaceId}/pages/${pageId}/verification`)
      .set(...bearer(person))
      .send({ verified: isVerified });

  const acceptBoth = async (pageId: string): Promise<void> => {
    const { revision } = await readReview(pageId);
    await decide(pageId, people.first, true, revision).expect(201);
    await decide(pageId, people.second, true, revision).expect(201);
  };

  beforeAll(async () => {
    testApp = await bootstrapTestApp();
    people.admin = await signIn('review-admin', 'ADMIN');
    people.author = await signIn('review-author', 'WORKER');
    people.first = await signIn('review-first', 'WORKER');
    people.second = await signIn('review-second', 'WORKER');
    const space = await api()
      .post('/api/v1/spaces')
      .set(...bearer(people.admin))
      .send({ name: 'Review', slug: `review-${String(Date.now())}`, visibility: SpaceVisibility.PUBLIC_INTERNAL })
      .expect(201);
    spaceId = (space.body as { id: string }).id;
    // Workspace membership starts with a person's first request.
    for (const person of [people.first, people.second]) {
      await api()
        .get('/api/v1/spaces')
        .set(...bearer(person))
        .expect(200);
    }
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('lets the author of a page and an administrator choose approvers, and nobody else', async () => {
    const pageId = await createPage('Who may ask');

    await setApprovers(pageId, people.first, [people.first]).expect(403);
    await setApprovers(pageId, people.author, [people.first]).expect(200);
    await setApprovers(pageId, people.admin, [people.first, people.second]).expect(200);
  });

  it('gives the seal only when every approver has accepted, and then protects the page', async () => {
    const pageId = await createPage('Seal');
    await setApprovers(pageId, people.author, [people.first, people.second]).expect(200);
    const { revision, status } = await readReview(pageId);

    await decide(pageId, people.first, true, revision).expect(201);
    const halfway = await readReview(pageId);
    await decide(pageId, people.second, true, revision).expect(201);
    const done = await readReview(pageId);

    expect(status).toBe('PENDING');
    expect(halfway).toMatchObject({ isProtected: false, status: 'PENDING' });
    expect(done).toMatchObject({ isProtected: true, status: 'VERIFIED' });
  });

  it('counts the person who asks as having accepted when they choose themselves', async () => {
    const pageId = await createPage('Self');

    await setApprovers(pageId, people.author, [people.author]).expect(200);

    expect(await readReview(pageId)).toMatchObject({ isProtected: false, status: 'VERIFIED' });
  });

  it('refuses to accept a text that has changed since it was read', async () => {
    const pageId = await createPage('Changed');
    await setApprovers(pageId, people.author, [people.first, people.second]).expect(200);
    const { revision } = await readReview(pageId);
    await decide(pageId, people.first, true, revision).expect(201);
    await api()
      .patch(`/api/v1/spaces/${spaceId}/pages/${pageId}/title`)
      .set(...bearer(people.author))
      .send({ title: 'Changed twice' })
      .expect(200);

    await decide(pageId, people.second, true, revision).expect(409);
    const after = await readReview(pageId);

    expect(after.revision).not.toBe(revision);
    expect(after.approvers.map((approver) => approver.decision)).toEqual(['PENDING', 'PENDING']);
  });

  it('gives no seal when somebody rejects', async () => {
    const pageId = await createPage('Rejected');
    await setApprovers(pageId, people.author, [people.first, people.second]).expect(200);
    const { revision } = await readReview(pageId);

    await decide(pageId, people.first, false, revision).expect(201);

    expect(await readReview(pageId)).toMatchObject({ isProtected: false, status: 'REJECTED' });
  });

  it('takes a decision only from an approver', async () => {
    const pageId = await createPage('Strangers');
    await setApprovers(pageId, people.author, [people.first]).expect(200);
    const { revision } = await readReview(pageId);

    await decide(pageId, people.second, true, revision).expect(403);
  });

  it('does not let the seal be given or taken around the approvers', async () => {
    const pageId = await createPage('Around');
    await setApprovers(pageId, people.author, [people.first, people.second]).expect(200);

    await verifyDirectly(pageId, people.author, true).expect(409);
    await acceptBoth(pageId);
    await verifyDirectly(pageId, people.second, true).expect(409);
    await verifyDirectly(pageId, people.first, false).expect(200);

    expect(await readReview(pageId)).toMatchObject({ approvers: [], isProtected: false, status: 'NONE' });
  });

  it('keeps the seal but not the protection when one approver is left', async () => {
    const pageId = await createPage('One left');
    await setApprovers(pageId, people.author, [people.first, people.second]).expect(200);
    await acceptBoth(pageId);

    await setApprovers(pageId, people.author, [people.first]).expect(200);

    expect(await readReview(pageId)).toMatchObject({ isProtected: false, status: 'VERIFIED' });
  });

  it('frees the page when the last approver is removed', async () => {
    const pageId = await createPage('None left');
    await setApprovers(pageId, people.author, [people.first, people.second]).expect(200);
    await acceptBoth(pageId);

    await setApprovers(pageId, people.admin, []).expect(200);

    expect(await readReview(pageId)).toMatchObject({ approvers: [], isProtected: false });
  });

  it('records that a seal given by hand was taken off', async () => {
    const pageId = await createPage('By hand');
    await verifyDirectly(pageId, people.author, true).expect(200);

    await verifyDirectly(pageId, people.author, false).expect(200);

    const history = await api()
      .get(`/api/v1/pages/${pageId}/review/history`)
      .set(...bearer(people.author))
      .expect(200);
    expect((history.body as { events: { kind: string }[] }).events.map((event) => event.kind)).toEqual([
      'VERIFICATION_REMOVED',
    ]);
  });

  it('takes both answers when the two approvers give them at once', async () => {
    const pageId = await createPage('At once');
    await setApprovers(pageId, people.author, [people.first, people.second]).expect(200);
    const { revision } = await readReview(pageId);

    await Promise.all([
      decide(pageId, people.first, true, revision).expect(201),
      decide(pageId, people.second, true, revision).expect(201),
    ]);

    expect(await readReview(pageId)).toMatchObject({ isProtected: true, status: 'VERIFIED' });
  });

  it('refuses an approver who cannot read the page', async () => {
    const closed = await api()
      .post('/api/v1/spaces')
      .set(...bearer(people.admin))
      .send({ name: 'Closed', slug: `closed-${String(Date.now())}`, visibility: SpaceVisibility.RESTRICTED })
      .expect(201);
    const page = await api()
      .post(`/api/v1/spaces/${(closed.body as { id: string }).id}/pages`)
      .set(...bearer(people.admin))
      .send({ content: pageContent('Secret'), parentId: null, title: 'Hidden' })
      .expect(201);

    await setApprovers((page.body as { id: string }).id, people.admin, [people.first]).expect(400);
  });
});
