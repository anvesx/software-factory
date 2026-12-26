/** Two looks at the same board at the same moment, and a look that fails halfway. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { card, database } from './fixtures.ts';

test('many first looks at once leave every card seen', async (t) => {
  const { assignments, person } = await database(t);
  const ana = await person('ana@example.com');
  const cards = [card('A-1'), card('A-2')];
  const looks = await Promise.all(Array.from({ length: 6 }, () => assignments.sync(ana, cards)));
  assert.deepEqual(looks.flat(), []);
});

test('a look waits while another holds the person', { timeout: 10_000 }, async (t) => {
  const { assignments, person, pool } = await database(t);
  const ana = await person('ana@example.com');
  const holder = await pool.connect();
  await holder.query('begin');
  await holder.query('select id from users where id = $1 for update', [ana]);
  let done = false;
  const look = assignments.sync(ana, []).then(() => {
    done = true;
  });
  await new Promise((resolve) => setTimeout(resolve, 200));
  const waited = !done;
  await holder.query('commit');
  holder.release();
  await look;
  assert.equal(waited, true);
});

test('a look that fails halfway saves nothing, so the next is still the first', async (t) => {
  const { assignments, person } = await database(t);
  const ana = await person('ana@example.com');
  const unreadable = { ticketId: 'A-2', title: null as unknown as string };
  await assert.rejects(assignments.sync(ana, [card('A-1'), unreadable]));
  assert.deepEqual(await assignments.list(ana), []);
  assert.deepEqual(await assignments.sync(ana, [card('A-1')]), []);
});
