/** Assigning a card is enough to start one run, and only one. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { card, watched } from './fixtures.ts';

test('a card assigned after connecting starts once, also after ten more looks', async () => {
  const { boards, starts, look, assignments } = watched();
  boards.ana = [card('A-1')];
  await look();
  assert.deepEqual(starts, [], 'it was assigned before connecting');
  boards.ana = [card('A-1'), card('A-2')];
  for (let i = 0; i < 11; i++) await look();
  assert.deepEqual(starts, ['ana A-2']);
  const saved = (await assignments.list('ana')).find(({ ticketId }) => ticketId === 'A-2');
  assert.deepEqual([saved?.outcome, saved?.runId], ['started', 'run-1']);
});

test('unassigned, then assigned again starts a second run', async () => {
  const { boards, starts, look } = watched();
  await look();
  for (const board of [[card('A-1')], [], [card('A-1')]]) {
    boards.ana = board;
    await look();
  }
  assert.deepEqual(starts, ['ana A-1', 'ana A-1']);
});

test('the same card on two boards starts for each person', async () => {
  const { boards, starts, look } = watched();
  await look();
  boards.ana = [card('A-1')];
  boards.ben = [card('A-1')];
  await look();
  assert.deepEqual(starts.toSorted(), ['ana A-1', 'ben A-1']);
});

test('a stop between start and saving it calls start again on the next look', async () => {
  const { boards, starts, look, assignments, deps } = watched();
  await look();
  boards.ana = [card('A-1')];
  const save = assignments.started;
  deps.assignments = {
    ...assignments,
    started: async () => {
      throw new Error('the database is gone');
    },
  };
  await look();
  deps.assignments = { ...assignments, started: save };
  await look();
  await look();
  assert.deepEqual(starts, ['ana A-1', 'ana A-1']);
  assert.equal((await assignments.list('ana'))[0]?.outcome, 'started');
});
