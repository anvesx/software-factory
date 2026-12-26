/** The first look at a board starts nothing; everything assigned later does. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { card, database, ids } from './fixtures.ts';

test('cards that were already assigned are seen, not pending', async (t) => {
  const { assignments, person } = await database(t);
  const ana = await person('ana@example.com');
  assert.deepEqual(await assignments.sync(ana, [card('A-1'), card('A-2')]), []);
  const saved = await assignments.list(ana);
  assert.deepEqual(ids(saved), ['A-1', 'A-2']);
  assert.ok(saved.every(({ outcome, assigned }) => outcome === 'seen' && assigned));
});

test('the first card on an empty board is pending', async (t) => {
  const { assignments, person } = await database(t);
  const ana = await person('ana@example.com');
  assert.deepEqual(await assignments.sync(ana, []), []);
  const pending = await assignments.sync(ana, [card('A-1', 'Fix the door')]);
  assert.equal(pending.length, 1);
  const [first] = pending;
  assert.ok(first);
  assert.match(first.at, /^2026-01-01T00:/, 'the time comes from the injected clock');
  assert.deepEqual(
    { ...first, at: '' },
    {
      userId: ana,
      ticketId: 'A-1',
      title: 'Fix the door',
      assigned: true,
      outcome: 'pending',
      runId: null,
      reason: null,
      at: '',
    },
  );
});

test('after forget the next look is a first look again', async (t) => {
  const { assignments, person, run } = await database(t);
  const ana = await person('ana@example.com');
  await assignments.sync(ana, []);
  await assignments.sync(ana, [card('A-1')]);
  await assignments.started(ana, 'A-1', await run('run-1', ana));
  await assignments.forget(ana);
  assert.deepEqual(await assignments.list(ana), []);
  assert.deepEqual(await assignments.sync(ana, [card('A-1'), card('B-1')]), []);
  assert.ok((await assignments.list(ana)).every(({ outcome }) => outcome === 'seen'));
  assert.deepEqual(ids(await assignments.sync(ana, [card('A-1'), card('B-2')])), ['B-2']);
});

test('each person has their own board', async (t) => {
  const { assignments, person } = await database(t);
  const ana = await person('ana@example.com');
  const ben = await person('ben@example.com');
  await assignments.sync(ana, []);
  assert.deepEqual(await assignments.sync(ben, [card('A-1')]), []);
  assert.deepEqual(ids(await assignments.sync(ana, [card('A-1')])), ['A-1']);
  await assignments.forget(ana);
  assert.deepEqual(ids(await assignments.list(ben)), ['A-1']);
});
