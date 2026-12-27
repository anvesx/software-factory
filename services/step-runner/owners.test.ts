/** Proves every step runs in its own owner's world, asked for once and only when needed. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Run } from '#contracts/handoff/run.ts';
import type { Step } from '#contracts/handoff/step.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleRepo, sampleRun, sampleTicket } from '#packages/test-kit/samples.ts';
import { stepRunner } from './step-runner.ts';
import { done, stepsWith } from './steps.ts';

/** Ticks once over `runs`; `refuse` maps an owner to the reason their world fails. */
async function factory(runs: Partial<Run>[], step: Step, refuse: Record<string, string> = {}) {
  const store = new MemoryRunStore();
  for (const run of runs) await store.create(sampleRun({ ticketId: `T-${run.id}`, ...run }));
  const asked: string[] = [];
  const world = async ({ id, ownerId }: Run) => {
    asked.push(id);
    const reason = refuse[`${ownerId}`];
    if (reason) throw new Error(reason);
    const tickets: TicketSource = {
      list: async () => [],
      get: async (ticketId) => sampleTicket({ id: ticketId, title: `Card of ${ownerId}` }),
      comment: async () => undefined,
      close: async () => undefined,
    };
    const repo = { ...sampleRepo(), name: `repo-of-${ownerId}` };
    return { tickets, repo, steps: stepsWith({ received: step }) };
  };
  const runner = stepRunner({ store, customerId: 'devx', maxAttempts: 3, world });
  await runner.tick();
  await runner.idle();
  return { store, asked, state: async (id: string) => (await store.get(id))?.state };
}

test('two owners get their own tickets and repos at the same time', {
  timeout: 5_000,
}, async () => {
  const seen: string[] = [];
  let release: () => void = () => undefined;
  const both = new Promise<void>((resolve) => {
    release = () => resolve();
  });
  const meet: Step = async ({ ticket, repo }) => {
    seen.push(`${ticket.title} in ${repo.name}`);
    if (seen.length === 2) release();
    await both;
    return { kind: 'done', note: 'ok' };
  };
  await factory(
    [
      { id: 'a', ownerId: 'ana' },
      { id: 'b', ownerId: 'bo' },
    ],
    meet,
  );
  assert.deepEqual(seen.sort(), ['Card of ana in repo-of-ana', 'Card of bo in repo-of-bo']);
});
test('a world that fails pauses only its own run, with the first line of the reason', async () => {
  const runs = [
    { id: 'a', ownerId: 'ana' },
    { id: 'b', ownerId: 'bo' },
  ];
  const f = await factory(runs, done, { ana: 'Pulse is not connected\nsecond line' });
  assert.equal(await f.state('a'), 'paused');
  assert.equal((await f.store.events('a')).at(-1)?.note, 'Pulse is not connected');
  assert.equal(await f.state('b'), 'screened');
});
test('a world is asked for once per step, and never for a run with nothing to do', async () => {
  const f = await factory(
    [
      { id: 'go' },
      { id: 'closed', state: 'closed' },
      { id: 'paused', state: 'paused', resumeState: 'received' },
      { id: 'waits', state: 'specified', waitingFor: 'plan-approval' },
    ],
    done,
  );
  assert.deepEqual(f.asked, ['go']);
});
