/** Cards that may not start, and services that fail for a while. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { card, watched } from './fixtures.ts';
import { StartRefused } from './watcher.ts';

test('a refusal is saved, told once on the card, and not tried again', async () => {
  const { boards, told, look, assignments, deps } = watched();
  let tries = 0;
  deps.start = async () => {
    tries++;
    throw new StartRefused('You already have a run for this card');
  };
  await look();
  boards.ana = [card('A-1')];
  await look();
  await look();
  assert.equal(tries, 1);
  assert.equal(told.length, 1);
  assert.match(told[0] ?? '', /^ana A-1 .*You already have a run for this card/s);
  const [saved] = await assignments.list('ana');
  assert.deepEqual(
    [saved?.outcome, saved?.reason],
    ['refused', 'You already have a run for this card'],
  );
});

test('a card with a problem is refused without calling start', async () => {
  const { boards, starts, told, look, assignments } = watched();
  await look();
  boards.ana = [card('A-1', 'The card has no text'), card('A-2')];
  await look();
  assert.deepEqual(starts, ['ana A-2']);
  assert.match(told[0] ?? '', /The card has no text/);
  const saved = (await assignments.list('ana')).find(({ ticketId }) => ticketId === 'A-1');
  assert.deepEqual([saved?.outcome, saved?.reason], ['refused', 'The card has no text']);
});

test('a comment that fails changes nothing: the card stays refused', async () => {
  const { boards, look, assignments, deps, starts } = watched();
  deps.tell = async () => {
    throw new Error('Pulse is down');
  };
  await look();
  boards.ana = [card('A-1', 'no text'), card('A-2')];
  await look();
  assert.equal((await assignments.list('ana'))[0]?.outcome, 'refused');
  assert.deepEqual(starts, ['ana A-2']);
});

test('a network error leaves the card pending, and the next look starts it', async () => {
  const { boards, starts, logged, look, deps } = watched();
  const { start } = deps;
  deps.start = async (connection, ticketId) => {
    if (ticketId === 'A-1') throw new Error('connect ECONNREFUSED');
    return start(connection, ticketId);
  };
  await look();
  boards.ana = [card('A-1'), card('A-2')];
  await look();
  assert.deepEqual(starts, ['ana A-2'], 'the next card still starts');
  assert.match(logged.join('\n'), /A-1.*ECONNREFUSED/);
  deps.start = start;
  await look();
  assert.deepEqual(starts, ['ana A-2', 'ana A-1']);
});

test('one person whose board cannot be read stops nobody else', async () => {
  const { boards, starts, logged, look, deps } = watched();
  await look();
  const { feedFor } = deps;
  deps.feedFor = async (connection) => {
    if (connection.userId === 'ana') throw new Error('Pulse refused the token');
    return feedFor(connection);
  };
  boards.ben = [card('B-1')];
  await look();
  assert.deepEqual(starts, ['ben B-1']);
  assert.match(logged.join('\n'), /ana.*Pulse refused the token/);
});
