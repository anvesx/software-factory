/** Proves an assigned card starts one run for its owner, under the same checks as a person. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunDetail, RunSummary } from '#contracts/api/console.ts';
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import { RunExists } from '#contracts/ports/work/run-store.ts';
import { sampleRepo, sampleTicket } from '#packages/test-kit/samples.ts';
import { person, setup, sourceOf } from './setup.ts';
import { startAssigned } from './start.ts';

const owner = { id: 'user-1', email: 'ana@example.com' };
const assign = ({ deps }: ReturnType<typeof setup>, ticketId = 'V1-900', who = owner) =>
  startAssigned(deps, { owner: who, ticketId });

test('the run belongs to the owner and says why it started', async () => {
  const app = setup();
  const id = await assign(app);
  const run = await app.store.get(id);
  assert.deepEqual([run?.ownerId, run?.ticketId, run?.state], ['user-1', 'V1-900', 'received']);
  const event = (await app.store.events(id)).at(-1);
  assert.equal(event?.note, 'Started because the card was assigned');
  assert.equal(event?.actor, 'ana@example.com');
  const { requester } = await app.call<RunDetail>('GET /api/runs/:id', person('viewer'), { id });
  assert.equal(requester, 'ana@example.com');
});

test('a card assigned twice has one run, and a second owner is refused while it is live', async () => {
  const app = setup();
  const first = await assign(app);
  assert.equal(await assign(app), first);
  await assert.rejects(assign(app, 'V1-900', { id: 'user-2', email: 'bo@example.com' }), RunExists);
  assert.equal((await app.store.list('devx')).length, 1);
});

for (const state of ['closed', 'cancelled', 'failed'] as const) {
  test(`after a ${state} run the card can start again`, async () => {
    const app = setup();
    const first = await app.store.get(await assign(app));
    assert(first);
    const end = { state, resumeState: null, waitingFor: null, attempt: 1 };
    await app.store.save(first, end, 'test', 'ended');
    assert.notEqual(await assign(app), first.id);
  });
}

test('a card that is not ready is refused with the reason, and no run is made', async () => {
  const app = setup([
    sampleTicket({ id: 'A', status: 'closed' }),
    sampleTicket({ id: 'B', blockedBy: ['C'] }),
    sampleTicket({ id: 'C' }),
    sampleTicket({ id: 'D', blockedBy: ['gone'] }),
  ]);
  const refused = (reason: RegExp) => (e: unknown) =>
    e instanceof BadRequest && reason.test(e.message);
  await assert.rejects(assign(app, 'A'), refused(/A is closed, not ready/));
  await assert.rejects(assign(app, 'B'), refused(/B waits for C/));
  await assert.rejects(assign(app, 'D'), refused(/D waits for gone/));
  await assert.rejects(assign(app, 'nope'), NotFound);
  assert.deepEqual(await app.store.list('devx'), []);
});

test('a ticket system that is down is not mistaken for an open blocker', async () => {
  const source = sourceOf([sampleTicket({ id: 'B', blockedBy: ['C'] })]);
  const get = async (id: string) => {
    if (id === 'C') throw new Error('Pulse is down');
    return source.get(id);
  };
  const app = setup([], async () => ({ tickets: { ...source, get }, repo: sampleRepo() }));
  await assert.rejects(assign(app, 'B'), /Pulse is down/);
  await assert.rejects(
    app.call<RunSummary>('POST /api/runs', person('owner'), {}, { value: 'B' }),
    /Pulse is down/,
  );
});
