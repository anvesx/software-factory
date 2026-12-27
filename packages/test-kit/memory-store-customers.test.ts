import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RunExists } from '#contracts/ports/work/run-store.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';

test('two customers can each open a live run for the same ticket number', async () => {
  const store = new MemoryRunStore();
  const first = sampleRun({ id: 'run-a', customerId: 'devx', ticketId: 'V1-900' });
  const second = sampleRun({ id: 'run-b', customerId: 'acme', ticketId: 'V1-900' });
  await store.create(first);
  await assert.doesNotReject(async () => store.create(second));
  const devxRuns = await store.list('devx');
  const acmeRuns = await store.list('acme');
  assert.deepEqual(
    devxRuns.map((r) => [r.id, r.ticketId]),
    [['run-a', 'V1-900']],
  );
  assert.deepEqual(
    acmeRuns.map((r) => [r.id, r.ticketId]),
    [['run-b', 'V1-900']],
  );
  assert.equal((await store.get('run-a'))?.customerId, 'devx');
  assert.equal((await store.get('run-b'))?.customerId, 'acme');
});

test('one customer opening a second live run for the same ticket gets RunExists', async () => {
  const store = new MemoryRunStore();
  await store.create(sampleRun({ id: 'run-a', customerId: 'devx', ticketId: 'V1-900' }));
  await assert.rejects(
    async () => store.create(sampleRun({ id: 'run-b', customerId: 'devx', ticketId: 'V1-900' })),
    (error: unknown) => error instanceof RunExists,
  );
  assert.equal(await store.get('run-b'), null);
  assert.equal((await store.list('devx')).length, 1);
});
