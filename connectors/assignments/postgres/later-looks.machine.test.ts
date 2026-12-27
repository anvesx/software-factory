/** What happens to a card's outcome from one look at the board to the next. */
import assert from 'node:assert/strict';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { card, database, ids } from './fixtures.ts';

async function onePending(t: TestContext) {
  const parts = await database(t);
  const ana = await parts.person('ana@example.com');
  await parts.assignments.sync(ana, []);
  await parts.assignments.sync(ana, [card('A-1')]);
  return { ...parts, ana };
}

test('a pending card is returned until it is started, also with a new title', async (t) => {
  const { assignments, ana, run } = await onePending(t);
  const again = await assignments.sync(ana, [card('A-1', 'New title')]);
  assert.deepEqual(
    again.map(({ title }) => title),
    ['New title'],
  );
  await assignments.started(ana, 'A-1', await run('run-1', ana));
  assert.deepEqual(await assignments.sync(ana, [card('A-1')]), []);
  const [saved] = await assignments.list(ana);
  assert.deepEqual([saved?.outcome, saved?.runId], ['started', 'run-1']);
});

test('a refused card keeps its reason and is not returned', async (t) => {
  const { assignments, ana } = await onePending(t);
  await assignments.refused(ana, 'A-1', 'The card names no paths');
  assert.deepEqual(await assignments.sync(ana, [card('A-1')]), []);
  const [saved] = await assignments.list(ana);
  assert.deepEqual([saved?.outcome, saved?.reason], ['refused', 'The card names no paths']);
});

test('a pending card that is unassigned is not returned', async (t) => {
  const { assignments, ana } = await onePending(t);
  assert.deepEqual(await assignments.sync(ana, []), []);
  assert.deepEqual(
    (await assignments.list(ana)).map(({ assigned }) => assigned),
    [false],
  );
});

test('a card assigned again is pending again, with nothing left of last time', async (t) => {
  const { assignments, ana, run } = await onePending(t);
  const outcomes = [
    async () => assignments.started(ana, 'A-1', await run('run-1', ana)),
    () => assignments.refused(ana, 'A-1', 'no'),
  ];
  for (const end of outcomes) {
    await end();
    await assignments.sync(ana, []);
    const [back] = await assignments.sync(ana, [card('A-1')]);
    assert.deepEqual([back?.outcome, back?.runId, back?.reason], ['pending', null, null]);
  }
});

test('a seen card that is unassigned and assigned again is pending', async (t) => {
  const { assignments, person } = await database(t);
  const ben = await person('ben@example.com');
  await assignments.sync(ben, [card('A-1')]);
  await assignments.sync(ben, []);
  assert.deepEqual(ids(await assignments.sync(ben, [card('A-1')])), ['A-1']);
});
