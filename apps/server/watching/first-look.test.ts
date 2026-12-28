/** Cards that were assigned before the person connected are remembered at once. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { firstLook } from './first-look.ts';

const card = { ticketId: 'V1-900', title: 'Greet people', problem: null };

function rig(assignedTo: () => Promise<(typeof card)[]>) {
  const synced: unknown[] = [];
  const logged: string[] = [];
  const look = firstLook({
    personOf: async () => 'pulse-ana',
    boardOf: async () => ({ assignedTo }),
    sync: async (userId, cards) => {
      synced.push([userId, cards]);
      return [];
    },
    log: (line) => void logged.push(line),
  });
  return { look, synced, logged };
}

test('the cards of the linked person are kept for that user', async () => {
  const { look, synced, logged } = rig(async () => [card]);
  await look('ana');
  assert.deepEqual(synced, [['ana', [card]]]);
  assert.deepEqual(logged, []);
});

test('no cards yet is also remembered, so the first new card starts a run', async () => {
  const { look, synced } = rig(async () => []);
  await look('ana');
  assert.deepEqual(synced, [['ana', []]]);
});

test('a board that cannot be read is logged and does not undo the connecting', async () => {
  const { look, synced, logged } = rig(async () => {
    throw new Error('Pulse is down');
  });
  await look('ana');
  assert.deepEqual(synced, []);
  assert.equal(logged.length, 1);
  assert.match(logged[0] ?? '', /Pulse is down/);
});
