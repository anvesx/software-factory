import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunDetail, RunSummary } from '#contracts/api/console.ts';
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import { sampleRun, sampleTicket } from '#packages/test-kit/samples.ts';
import { person, setup } from './setup.ts';

const me = person('requester', 'ravi@example.com');
const start = (app: ReturnType<typeof setup>, value = 'V1-900') =>
  app.call<RunSummary>('POST /api/runs', me, {}, { value });

test('a ready ticket starts a run with the signed-in person as requester', async () => {
  const app = setup();
  const made = await start(app);
  assert.equal(made.requester, 'ravi@example.com');
  assert.deepEqual(
    [made.state, made.stage, made.status, made.attempt],
    ['received', 'intake', 'working', 1],
  );
  const listed = await app.call<RunSummary[]>('GET /api/runs', me);
  assert.deepEqual(listed, [made]);
});

test('a todo ticket and one with an open blocker are refused with the reason', async () => {
  const app = setup([
    sampleTicket({ id: 'A', status: 'todo' }),
    sampleTicket({ id: 'B', blockedBy: ['C'] }),
    sampleTicket({ id: 'C' }),
  ]);
  const refused = (reason: RegExp) => (e: unknown) =>
    e instanceof BadRequest && reason.test(e.message);
  await assert.rejects(start(app, 'A'), refused(/A is todo, not ready/));
  await assert.rejects(start(app, 'B'), refused(/waits for C/));
  await assert.rejects(app.call('POST /api/runs', me, {}, null), BadRequest);
  await assert.rejects(start(app, 'nope'), NotFound);
  assert.deepEqual(await app.store.list('devx'), []);
});

test("another customer's run is not found", async () => {
  const app = setup();
  const { version, updatedAt, ...other } = sampleRun({ id: 'theirs', customerId: 'acme' });
  await app.store.create(other);
  for (const id of ['theirs', 'missing']) {
    await assert.rejects(app.call<RunDetail>('GET /api/runs/:id', me, { id }), NotFound);
  }
  assert.deepEqual(await app.call('GET /api/runs', me), []);
});
