/** Proves reading and refusing ticket files. */
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { BadTicket, fileTickets } from './file-tickets.ts';
import { setup, text } from './temp-tickets.ts';

test('a ticket file comes back with every field filled', async (t) => {
  const { source } = setup(t, { 'A-1.md': text('A-1'), 'A-2.md': text('A-2', { paths: '' }) });
  const { target, ...ticket } = await source.get('A-1');
  assert.deepEqual(target, { repository: null, branch: null });
  assert.deepEqual(ticket, {
    id: 'A-1',
    title: 'Fix the thing',
    body: '## Why\n\nBecause.',
    type: 'bug-fix',
    requester: 'ana@factory.local',
    status: 'ready',
    blockedBy: ['V1-001', 'V1-002'],
    allowedPaths: ['a/b', 'docs/c.md'],
  });
  assert.deepEqual((await source.get('A-2')).allowedPaths, []);
});

test('tickets come back in id order', async (t) => {
  const names = ['B-1', 'A-2', 'A-10', 'A-1'];
  const { source } = setup(t, Object.fromEntries(names.map((id) => [`${id}.md`, text(id)])));
  assert.deepEqual(
    (await source.list()).map((ticket) => ticket.id),
    ['A-1', 'A-10', 'A-2', 'B-1'],
  );
});

const broken = {
  'a missing type': text('A-1').replace('type: bug-fix\n', ''),
  'an unknown type': text('A-1', { type: 'epic' }),
  'a wrong status': text('A-1', { status: 'done' }),
  'a file name that differs from the id': text('A-2'),
};
for (const [what, body] of Object.entries(broken)) {
  test(`${what} is refused as a bad ticket`, async (t) => {
    const { source } = setup(t, { 'A-1.md': body });
    const isBad = (error: unknown) => error instanceof BadTicket && error.file.endsWith('A-1.md');
    await assert.rejects(source.get('A-1'), isBad);
    await assert.rejects(source.list(), isBad);
  });
}

test('an empty list may have no space after its colon', async (t) => {
  const body = text('A-1', { blockedBy: '' }).replace('blockedBy: ', 'blockedBy:');
  const { source } = setup(t, { 'A-1.md': body });
  assert.deepEqual((await source.get('A-1')).blockedBy, []);
});

test('a markdown file whose name is no id is refused, not skipped', async (t) => {
  const { source } = setup(t, { 'A_1.md': text('A-1') });
  await assert.rejects(source.list(), BadTicket);
});

test("this repo's own tickets parse", async () => {
  const ticketsDir = path.join(import.meta.dirname, '../../../tickets');
  const source = fileTickets({ ticketsDir, notesDir: tmpdir(), now: () => new Date() });
  assert.ok((await source.list()).some((ticket) => ticket.id === 'V1-003'));
});
