/** Proves ids stay inside the folders, and comments and closing are kept in the notes folder. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { TicketNotFound } from '#contracts/ports/work/ticket-source.ts';
import { fileTickets } from './file-tickets.ts';
import { setup, text } from './temp-tickets.ts';

test('an id that could reach outside the folder is not found', async (t) => {
  const { root, source } = setup(t, {});
  writeFileSync(path.join(root, 'secret.md'), text('secret'));
  await assert.rejects(source.get('../secret'), TicketNotFound);
  await assert.rejects(source.comment('../secret', 'ana', 'hi'), TicketNotFound);
  await assert.rejects(source.close('../secret'), TicketNotFound);
});

test('an unknown id is not found, even when only the letter case differs', async (t) => {
  const { source } = setup(t, { 'A-1.md': text('A-1') });
  await assert.rejects(source.get('A-9'), TicketNotFound);
  await assert.rejects(source.get('a-1'), TicketNotFound);
});

test('two comments are both kept, in order', async (t) => {
  const { notesDir, source } = setup(t, { 'A-1.md': text('A-1') });
  await source.comment('A-1', 'ana', 'first\nsecond line');
  await source.comment('A-1', 'bo', 'third');
  const lines = readFileSync(path.join(notesDir, 'A-1.jsonl'), 'utf8').trimEnd().split('\n');
  const at = '2026-01-02T03:04:05.000Z';
  assert.deepEqual(
    lines.map((line) => JSON.parse(line)),
    [
      { at, author: 'ana', text: 'first\nsecond line' },
      { at, author: 'bo', text: 'third' },
    ],
  );
});

test('a closed ticket stays closed and its file is unchanged', async (t) => {
  const { ticketsDir, options, source } = setup(t, { 'A-1.md': text('A-1') });
  await source.close('A-1');
  await source.close('A-1');
  assert.equal((await fileTickets(options).get('A-1')).status, 'closed');
  assert.equal((await fileTickets(options).list())[0]?.status, 'closed');
  assert.equal(readFileSync(path.join(ticketsDir, 'A-1.md'), 'utf8'), text('A-1'));
});
