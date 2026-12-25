import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { randomUUID } from 'node:crypto';
import { SpaceVisibility } from '@neuma/db';
import type {
  NotificationPageView,
  PageContent,
  PageProposal,
  PageReviewEvent,
  ReviewPendingItem,
} from '@neuma/shared';
import request from 'supertest';
import { PageVerificationExpiryScheduler } from '@/modules/pages/infrastructure/schedulers/page.verification-expiry.scheduler';
import { PrismaService } from '@/prisma/prisma.service';
import { createAccount, loginUser } from '../helpers/auth.helper';
import { bootstrapTestApp, type TestApp } from '../helpers/test-app.helper';

const PASSWORD = 'plainPassword123';
const DAY = 86_400_000;

const document = (id: string, text: string): PageContent => ({
  content: [{ attrs: { id }, content: [{ text, type: 'text' }], type: 'paragraph' }],
  schemaVersion: 1,
  type: 'doc',
});

interface Person {
  readonly id: string;
  readonly token: string;
}

interface Page {
  readonly block: string;
  readonly id: string;
}

type Name = 'admin' | 'first' | 'second' | 'writer';

describe('Review notices, pending list and trail (Integration)', () => {
  let testApp: TestApp;
  let spaceId = '';
  const people: Record<Name, Person> = {
    admin: { id: '', token: '' },
    first: { id: '', token: '' },
    second: { id: '', token: '' },
    writer: { id: '', token: '' },
  };

  const api = () => request(testApp.getServer());
  const bearer = (person: Person): [string, string] => ['Authorization', `Bearer ${person.token}`];

  const signIn = async (name: Name, role: 'ADMIN' | 'WORKER'): Promise<Person> => {
    const email = `trail-${name}-${String(Date.now())}@test.com`;
    await createAccount(testApp, { email, name, password: PASSWORD });
    const { User } = testApp.get(PrismaService).models;
    await User.where({ email }).updateFirst({ role });
    const user = await User.select('id').where({ email }).first();
    const person = { id: user?.id ?? '', token: (await loginUser(testApp, email, PASSWORD)).accessToken };
    // The first request is what gives an account its membership of the workspace.
    await api()
      .get('/api/v1/spaces')
      .set(...bearer(person))
      .expect(200);
    return person;
  };

  const createPage = async (): Promise<Page> => {
    const block = `block-${randomUUID()}`;
    const response = await api()
      .post(`/api/v1/spaces/${spaceId}/pages`)
      .set(...bearer(people.admin))
      .send({ content: document(block, 'One'), parentId: null, title: 'Rules' })
      .expect(201);
    return { block, id: (response.body as { id: string }).id };
  };

  const setApprovers = (pageId: string, approvers: readonly Person[]) =>
    api()
      .put(`/api/v1/pages/${pageId}/review/approvers`)
      .set(...bearer(people.admin))
      .send({ approverIds: approvers.map(({ id }) => id) })
      .expect(200);

  const decide = async (pageId: string, person: Person, accepted: boolean): Promise<void> => {
    const review = await api()
      .get(`/api/v1/pages/${pageId}/review`)
      .set(...bearer(person))
      .expect(200);
    await api()
      .post(`/api/v1/pages/${pageId}/review/decision`)
      .set(...bearer(person))
      .send({ accepted, revision: (review.body as { revision: string }).revision })
      .expect(201);
  };

  const protectedPage = async (): Promise<Page> => {
    const page = await createPage();
    await setApprovers(page.id, [people.first, people.second]);
    await decide(page.id, people.first, true);
    await decide(page.id, people.second, true);
    return page;
  };

  const sendProposal = async (page: Page, label: string): Promise<PageProposal> => {
    const base = `/api/v1/pages/${page.id}/proposals`;
    const draft = await api()
      .post(base)
      .set(...bearer(people.writer))
      .send({ content: document(page.block, 'One, proposed'), label })
      .expect(201);
    const sent = await api()
      .post(`${base}/${(draft.body as PageProposal).id}/send`)
      .set(...bearer(people.writer))
      .expect(201);
    return sent.body as PageProposal;
  };

  const answer = (page: Page, proposal: PageProposal, person: Person, decision: string, comment = '') =>
    api()
      .post(`/api/v1/pages/${page.id}/proposals/${proposal.id}/decision`)
      .set(...bearer(person))
      .send({ comment, decision, revision: proposal.revision })
      .expect(201);

  const noticesOf = async (person: Person, pageId: string) => {
    const response = await api()
      .get('/api/v1/notifications?limit=100')
      .set(...bearer(person))
      .expect(200);
    return (response.body as NotificationPageView).notifications
      .filter((notification) => notification.pageId === pageId)
      .map(({ excerpt, kind }) => ({ excerpt, kind }));
  };

  const kindsOf = async (person: Person, pageId: string): Promise<string[]> =>
    (await noticesOf(person, pageId)).map(({ kind }) => kind).toSorted();

  const pendingOf = async (person: Person, pageId: string): Promise<ReviewPendingItem[]> => {
    const response = await api()
      .get('/api/v1/reviews/pending')
      .set(...bearer(person))
      .expect(200);
    return (response.body as { items: ReviewPendingItem[] }).items.filter((item) => item.pageId === pageId);
  };

  const historyOf = async (person: Person, pageId: string): Promise<PageReviewEvent[]> => {
    const response = await api()
      .get(`/api/v1/pages/${pageId}/review/history`)
      .set(...bearer(person))
      .expect(200);
    return (response.body as { events: PageReviewEvent[] }).events;
  };

  const setNotices = (person: Person, enabled: boolean) =>
    api()
      .put('/api/v1/reviews/notices')
      .set(...bearer(person))
      .send({ enabled })
      .expect(200);

  beforeAll(async () => {
    testApp = await bootstrapTestApp();
    people.admin = await signIn('admin', 'ADMIN');
    for (const name of ['first', 'second', 'writer'] as const) people[name] = await signIn(name, 'WORKER');
    const space = await api()
      .post('/api/v1/spaces')
      .set(...bearer(people.admin))
      .send({ name: 'Trail', slug: `trail-${String(Date.now())}`, visibility: SpaceVisibility.PUBLIC_INTERNAL })
      .expect(201);
    spaceId = (space.body as { id: string }).id;
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('tells each new approver they are asked, and the requester when somebody rejects', async () => {
    const page = await createPage();
    await setApprovers(page.id, [people.first, people.second]);
    await decide(page.id, people.second, false);

    expect(await kindsOf(people.first, page.id)).toEqual(['VERIFICATION_ASKED']);
    expect(await kindsOf(people.admin, page.id)).toEqual(['VERIFICATION_REJECTED']);
  });

  it('tells the approvers about a proposal and its author about each answer, with the comment', async () => {
    const page = await protectedPage();
    const proposal = await sendProposal(page, 'Clearer');
    await answer(page, proposal, people.first, 'CHANGES_REQUESTED', 'Say when');

    expect(await noticesOf(people.second, page.id)).toContainEqual({ excerpt: 'Clearer', kind: 'PROPOSAL_SENT' });
    expect(await noticesOf(people.writer, page.id)).toContainEqual({ excerpt: 'Say when', kind: 'PROPOSAL_ANSWERED' });
  });

  it('lists what is waiting for each person without opening the page', async () => {
    const asked = await createPage();
    await setApprovers(asked.id, [people.first, people.second]);
    const page = await protectedPage();
    const proposal = await sendProposal(page, 'Clearer');

    expect(await pendingOf(people.first, asked.id)).toMatchObject([{ isOverdue: false, kind: 'verification' }]);
    expect(await pendingOf(people.first, page.id)).toMatchObject([{ kind: 'proposal', label: 'Clearer' }]);
    expect(await pendingOf(people.writer, page.id)).toEqual([]);

    await answer(page, proposal, people.first, 'APPROVED');
    await answer(page, proposal, people.second, 'CHANGES_REQUESTED', 'Say when');

    expect(await pendingOf(people.first, page.id)).toEqual([]);
    expect(await pendingOf(people.writer, page.id)).toMatchObject([{ kind: 'changes', proposalId: proposal.id }]);
  });

  it('marks a proposal that has waited more than a week', async () => {
    const page = await protectedPage();
    const proposal = await sendProposal(page, 'Old');
    await testApp
      .get(PrismaService)
      .models.PageProposal.where({ id: proposal.id })
      .updateFirst({ sentAt: new Date(Date.now() - 8 * DAY) });

    expect(await pendingOf(people.first, page.id)).toMatchObject([{ isOverdue: true }]);
  });

  it('stops the notices of whoever turns them off and keeps the pending list', async () => {
    await setNotices(people.second, false);
    const page = await protectedPage();
    await sendProposal(page, 'Quiet');

    expect(await kindsOf(people.second, page.id)).toEqual([]);
    expect(await pendingOf(people.second, page.id)).toMatchObject([{ kind: 'proposal' }]);
    await setNotices(people.second, true);
  });

  it('records who changed the approvers and tells the ones who were there', async () => {
    const page = await protectedPage();
    await setApprovers(page.id, [people.first]);
    await setApprovers(page.id, []);

    const events = await historyOf(people.writer, page.id);

    expect(events.map(({ actorName, approverNames, kind }) => ({ actorName, approverNames, kind }))).toEqual([
      { actorName: 'admin', approverNames: [], kind: 'APPROVERS_REMOVED' },
      { actorName: 'admin', approverNames: ['first'], kind: 'APPROVERS_CHANGED' },
      { actorName: 'admin', approverNames: ['first', 'second'], kind: 'APPROVERS_CHANGED' },
    ]);
    expect(await kindsOf(people.second, page.id)).toContain('APPROVERS_CHANGED');
    expect(await kindsOf(people.first, page.id)).toContain('APPROVERS_CHANGED');
  });

  it('records the seal being removed by hand', async () => {
    const page = await protectedPage();
    await api()
      .patch(`/api/v1/spaces/${spaceId}/pages/${page.id}/verification`)
      .set(...bearer(people.first))
      .send({ verified: false })
      .expect(200);

    expect((await historyOf(people.admin, page.id))[0]).toMatchObject({
      actorName: 'first',
      kind: 'VERIFICATION_REMOVED',
    });
    expect(await kindsOf(people.second, page.id)).toContain('APPROVERS_CHANGED');
  });

  it('tells approvers and requester once when the seal expires', async () => {
    const page = await protectedPage();
    await testApp
      .get(PrismaService)
      .models.Block.where({ id: page.id })
      .updateFirst({ verificationExpiresAt: new Date(Date.now() - DAY) });
    const scheduler = testApp.get(PageVerificationExpiryScheduler);

    await scheduler.runOnce();
    await scheduler.runOnce();

    const expired = (await kindsOf(people.first, page.id)).filter((kind) => kind === 'VERIFICATION_EXPIRED');
    expect(expired).toHaveLength(1);
    expect(await kindsOf(people.admin, page.id)).toContain('VERIFICATION_EXPIRED');
  });

  it('keeps the history of proposals after the page stops being protected, and names it on the version', async () => {
    const page = await protectedPage();
    const proposal = await sendProposal(page, 'Kept');
    await answer(page, proposal, people.first, 'APPROVED');
    await answer(page, proposal, people.second, 'APPROVED');
    await api()
      .post(`/api/v1/pages/${page.id}/proposals/${proposal.id}/apply`)
      .set(...bearer(people.writer))
      .send({ revision: proposal.revision })
      .expect(201);
    await setApprovers(page.id, []);

    const listed = await api()
      .get(`/api/v1/pages/${page.id}/proposals`)
      .set(...bearer(people.writer))
      .expect(200);
    const versions = await api()
      .get(`/api/v1/spaces/${spaceId}/pages/${page.id}/versions`)
      .set(...bearer(people.writer))
      .expect(200);

    expect(listed.body).toMatchObject([{ id: proposal.id, status: 'APPLIED' }]);
    expect((versions.body as { items: { proposalLabel: null | string }[] }).items[0]?.proposalLabel).toBe('Kept');
  });
});
