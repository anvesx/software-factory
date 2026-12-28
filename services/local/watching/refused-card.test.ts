/** A card that names an unknown repo starts no run and gets one comment, also after a restart. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { FullConnection } from '#contracts/ports/accounts/connections.ts';
import { startAssigned } from '#features/runs/start/start.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleTicket } from '#packages/test-kit/samples.ts';
import { memoryAssignments } from '#services/watcher/memory-assignments.ts';
import { watchOnce } from '#services/watcher/watcher.ts';
import { assignedStarter } from './start-assigned.ts';

const card = sampleTicket({ target: { repository: 'acme/other', branch: null } });
const connection = { userId: 'ana', pulse: { personId: 'pulse-ana' } } as FullConnection;
const people = { list: async () => [{ id: 'ana', email: 'ana@example.com' }] };

const world = {
  tickets: {
    list: async () => [card],
    get: async () => card,
    comment: async () => assert.fail('the start itself comments nothing'),
    close: async () => assert.fail('nothing is closed'),
  },
  repos: [{ repo: 'acme/shop', repositoryId: 1, parentBranch: 'main' }],
  branchExists: async () => true,
};

/** A factory that was just started, over what the database still holds. */
function factory(assignments: ReturnType<typeof memoryAssignments>, told: string[]) {
  const store = new MemoryRunStore();
  const deps = { store, worldFor: async () => world, customerId: 'devx', factoryVersion: 'v' };
  const start = (request: Parameters<typeof startAssigned>[1]) =>
    startAssigned({ ...deps, newId: () => 'run-1' }, request);
  let assigned: { ticketId: string; title: string; problem: null }[] = [];
  const watcher = {
    connections: async () => [connection],
    assignments,
    feedFor: async () => ({ assignedTo: async () => assigned }),
    start: assignedStarter(people, start),
    tell: async (_: FullConnection, ticketId: string, text: string) => {
      told.push(`${ticketId} ${text}`);
    },
    log: (line: string) => assert.fail(line),
  };
  const assign = () => {
    assigned = [{ ticketId: card.id, title: card.title, problem: null }];
  };
  return { store, assign, look: () => watchOnce(watcher) };
}

test('the refused card is told once, and a restarted factory does not tell it again', async () => {
  const assignments = memoryAssignments();
  const told: string[] = [];
  const first = factory(assignments, told);
  await first.look();
  first.assign();
  await first.look();
  await first.look();
  const restarted = factory(assignments, told);
  restarted.assign();
  await restarted.look();

  assert.equal(told.length, 1);
  assert.match(told[0] ?? '', /names the repository acme\/other, .*connected acme\/shop\./);
  assert.deepEqual(await restarted.store.list('devx'), []);
});
