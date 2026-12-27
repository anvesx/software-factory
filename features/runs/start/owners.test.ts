/** Proves everybody sees every run, read with its owner's connection, even when one is broken. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunDetail, RunSummary } from '#contracts/api/console.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import { sampleRepo, sampleRun, sampleTicket } from '#packages/test-kit/samples.ts';
import { person, setup, sourceOf } from './setup.ts';

/** Ana and Bo are connected to their own cards. Nobody else is connected. */
async function team() {
  const asked: string[] = [];
  const app = setup([], async (userId) => {
    asked.push(userId);
    if (!['ana', 'bo'].includes(userId)) throw new NotConnected('Pulse');
    const cards = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'].map((id) =>
      sampleTicket({ id, title: `${id} of ${userId}` }),
    );
    return { tickets: sourceOf(cards), repo: sampleRepo() };
  });
  const owners = { T1: 'ana', T2: 'ana', T3: 'bo', T4: 'gone', T5: null };
  for (const [id, ownerId] of Object.entries(owners)) {
    await app.store.create(sampleRun({ id: `run-${id}`, ownerId, ticketId: id }));
  }
  return { ...app, asked };
}
const viewer = person('viewer');

test('each run has the title its owner sees, or its ticket id when that cannot be read', async () => {
  const app = await team();
  const runs = await app.call<RunSummary[]>('GET /api/runs', viewer);
  const titles = Object.fromEntries(runs.map(({ id, title }) => [id, title]));
  assert.deepEqual(titles, {
    'run-T1': 'T1 of ana',
    'run-T2': 'T2 of ana',
    'run-T3': 'T3 of bo',
    'run-T4': 'T4',
    'run-T5': 'T5',
  });
  assert.deepEqual(app.asked.sort(), ['ana', 'bo', 'gone']);
});

test('one run opens for anybody, also when its owner is no longer connected', async () => {
  const app = await team();
  const title = async (id: string) =>
    (await app.call<RunDetail>('GET /api/runs/:id', viewer, { id })).title;
  assert.equal(await title('run-T3'), 'T3 of bo');
  assert.equal(await title('run-T4'), 'T4');
  assert.equal(await title('run-T5'), 'T5');
});

test('without a connection the ticket list is empty, but another failure is not hidden', async () => {
  const app = await team();
  assert.deepEqual(await app.call('GET /api/tickets', viewer), []);
  const broken = setup([], async () => {
    throw new Error('the database is down');
  });
  await assert.rejects(broken.call('GET /api/tickets', viewer), /database is down/);
});

test('starting a run saves its owner and asks for their connection once', async () => {
  const app = await team();
  const ana = { ...person('requester'), id: 'ana' };
  const made = await app.call<RunSummary>('POST /api/runs', ana, {}, { value: 'T6' });
  assert.equal((await app.store.get(made.id))?.ownerId, 'ana');
  assert.equal(made.title, 'T6 of ana');
  assert.deepEqual(app.asked, ['ana']);
});
