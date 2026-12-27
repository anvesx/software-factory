// Shows what happens when someone types a note for a run: who wrote it, when, and what is refused.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import type { Run } from '#contracts/handoff/run.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { steerRoutes } from './routes.ts';

const me = { id: 'u1', email: 'asha@example.com', name: 'Asha', role: 'approver' as const };

async function steering(over: Partial<Run> = {}) {
  const store = new MemoryRunStore();
  const run = await store.create(sampleRun({ state: 'building', ...over }));
  let ids = 0;
  const [route] = steerRoutes({ store, customerId: 'devx', newId: () => `n${++ids}`, now });
  assert.ok(route);
  const say = (body: unknown, id = run.id) =>
    route.handle({ me, params: { id }, query: {}, body } as Parameters<typeof route.handle>[0]);
  return { route, say, notes: () => store.evidence(run).all('steer-note') };
}

function now(): Date {
  return new Date('2026-01-01T09:00:00.000Z');
}

test('a note is kept with its writer and its time', async () => {
  const { route, say, notes } = await steering();
  assert.deepEqual(
    [route.method, route.path, route.needs],
    ['POST', '/api/runs/:id/steer', 'steer'],
  );
  assert.deepEqual(await say({ text: '  Keep it small ' }), { ok: true });
  await say({ text: 'And add a test' });
  const at = '2026-01-01T09:00:00.000Z';
  assert.deepEqual(await notes(), [
    { id: 'n1', author: me.email, text: 'Keep it small', at },
    { id: 'n2', author: me.email, text: 'And add a test', at },
  ]);
});

test('an empty note is refused', async () => {
  const { say, notes } = await steering();
  for (const body of [{}, { text: '  ' }, { text: 7 }, null, 'words']) {
    await assert.rejects(say(body), new BadRequest('Write something first.'));
  }
  assert.deepEqual(await notes(), []);
});

test('a note may have 4,000 characters and no more', async () => {
  const { say, notes } = await steering();
  await say({ text: 'x'.repeat(4000) });
  await assert.rejects(
    say({ text: 'x'.repeat(4001) }),
    new BadRequest('Keep it to 4,000 characters.'),
  );
  assert.equal((await notes()).length, 1);
});

test('a run that is over takes no notes', async () => {
  for (const state of ['closed', 'failed', 'cancelled'] as const) {
    const { say, notes } = await steering({ state });
    await assert.rejects(say({ text: 'Hello' }), new BadRequest('This run is over.'));
    assert.deepEqual(await notes(), []);
  }
});

test('a missing run and a run of another customer look the same', async () => {
  const { say } = await steering();
  await assert.rejects(say({ text: 'Hello' }, 'nope'), new NotFound('There is no such run.'));
  const other = await steering({ customerId: 'someone-else' });
  await assert.rejects(other.say({ text: 'Hello' }), new NotFound('There is no such run.'));
});
