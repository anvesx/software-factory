/** Proves that a card in Pulse decides whether a run starts. */
import assert from 'node:assert/strict';
import { type TestContext, test } from 'node:test';
import { card, connect } from '#connectors/ticket-source/pulse/fake-pulse.ts';
import type { Me } from '#contracts/api/console.ts';
import { startRun } from '#features/runs/start.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';

const me: Me = { id: 'ana', email: 'ana@factory.local', name: 'Ana', role: 'owner' };

async function setup(t: TestContext, cards: Parameters<typeof connect>[1]) {
  const store = new MemoryRunStore();
  const pulse = await connect(t, cards);
  const worldFor = async () => ({
    tickets: pulse.source,
    repo: { name: 'factory' },
  });
  const deps = {
    store,
    worldFor,
    customerId: 'devx',
    newId: () => 'run-1',
    factoryVersion: 'abc123',
  };
  const start = (id: string) => startRun(deps, me, { value: id });
  return { pulse, start, runs: () => store.list('devx') };
}

test('a card waits for its open blocker, and starts once the blocker is done', async (t) => {
  const { pulse, start, runs } = await setup(t, [
    card('A-1', { 'Blocked by': 'A-2' }),
    card('A-2'),
  ]);
  await assert.rejects(start('A-1'), /A-1 waits for A-2/);
  assert.deepEqual(await runs(), []);
  await pulse.source.close('A-2');
  assert.equal((await start('A-1')).run.ticketId, 'A-1');
});

test('no run starts from a broken card, a card in progress, or a silent Pulse', async (t) => {
  const { pulse, start, runs } = await setup(t, [
    card('A-1', { 'May change only': null }),
    card('A-2', {}, { status: 'IN_PROGRESS' }),
    card('A-3'),
  ]);
  await assert.rejects(start('A-1'), /A-1.*May change only/);
  await assert.rejects(start('A-2'), /A-2 is todo/);
  pulse.state.now += 5_000;
  await pulse.stop();
  await assert.rejects(start('A-3'), /Pulse failed.*no answer/);
  assert.deepEqual(await runs(), []);
});

test('a blocker that cannot be read or found still blocks', async (t) => {
  const { start, runs } = await setup(t, [
    card('A-1', { 'Blocked by': 'A-2' }),
    card('A-2', { 'Kind of work': 'epic' }, { status: 'COMPLETED' }),
    card('A-3', { 'Blocked by': 'A-9' }),
  ]);
  await assert.rejects(start('A-1'), /A-2.*Kind of work/);
  await assert.rejects(start('A-3'), /A-3 waits for A-9/);
  assert.deepEqual(await runs(), []);
});
