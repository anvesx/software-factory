/** Proves reading cards from Pulse, and refusing the ones with a missing or broken fact. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TicketNotFound } from '#contracts/ports/ticket-source.ts';
import { card, connect, TOKEN } from './fake-pulse.ts';
import { BadCard } from './parse-card.ts';

test('a card comes back with every field filled', async (t) => {
  const facts = {
    'Blocked by': 'V1-001 Set up (project setup, done), V1-002 Add totals (open)',
    'May change only': '`a/b`, and in `docs/c.md` only the first table',
  };
  const { source, asked } = await connect(t, [card('A-1', facts)]);
  assert.deepEqual(await source.get('A-1'), {
    id: 'A-1',
    title: 'Fix the thing',
    body: '## Why\n\nBecause.',
    type: 'bug-fix',
    requester: 'ana@factory.local',
    status: 'ready',
    blockedBy: ['V1-001', 'V1-002'],
    allowedPaths: ['a/b', 'docs/c.md'],
  });
  const expected = { route: 'GET /api/tasks?projectId=project-1', body: null };
  assert.deepEqual(asked, [{ ...expected, token: `Bearer ${TOKEN}` }]);
});

test('cards come back in id order, each with its own state', async (t) => {
  const { source } = await connect(t, [
    card('B-1', {}, { status: 'COMPLETED' }),
    card('A-2', {}, { status: 'IN_PROGRESS' }),
    card('A-10'),
  ]);
  assert.deepEqual(
    (await source.list()).map(({ id, status }) => [id, status]),
    // A card somebody already works on must not be started a second time.
    [
      ['A-10', 'ready'],
      ['A-2', 'todo'],
      ['B-1', 'closed'],
    ],
  );
});

test('an unknown id is not found, even when only the letter case differs', async (t) => {
  const { source, writes } = await connect(t, [card('A-1')]);
  for (const id of ['A-9', 'a-1', '', 'A']) {
    await assert.rejects(source.get(id), TicketNotFound);
    await assert.rejects(source.comment(id, 'ana', 'hi'), TicketNotFound);
    await assert.rejects(source.close(id), TicketNotFound);
  }
  assert.deepEqual(writes(), []);
});

test('a card made by nobody the factory knows is not passed off as a known person', async (t) => {
  const { source } = await connect(t, [
    card('A-1', {}, { creator: { id: 'user-bo', name: 'ana@factory.local' } }),
    card('A-2', {}, { creator: null }),
    card('A-3', {}, { creator: { id: 'constructor', name: 'Bo' } }),
  ]);
  assert.deepEqual(
    (await source.list()).map(({ requester }) => requester),
    ['Pulse user user-bo', 'an unknown Pulse user', 'Pulse user constructor'],
  );
});

test('one broken card is refused by name, and does not hide a good one', async (t) => {
  const { source } = await connect(t, [card('A-1'), card('A-2', { 'Kind of work': 'epic' })]);
  const names = (error: unknown) =>
    error instanceof BadCard && /A-2.*Kind of work/.test(`${error}`);
  await assert.rejects(source.list(), names);
  await assert.rejects(source.get('A-2'), names);
  assert.equal((await source.get('A-1')).id, 'A-1');
});
