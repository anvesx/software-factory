/** Proves a comment's file is kept in the notes folder, and nowhere else. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { setup, text } from './temp-tickets.ts';

test('keeps the file beside the notes and names it in the note', async (t) => {
  const { notesDir, source } = setup(t, { 'A-1.md': text('A-1') });
  await source.comment('A-1', 'factory', 'Ready', { name: 'A-1-plan.md', text: '# Plan\n' });
  assert.equal(readFileSync(path.join(notesDir, 'A-1-plan.md'), 'utf8'), '# Plan\n');
  assert.deepEqual(JSON.parse(readFileSync(path.join(notesDir, 'A-1.jsonl'), 'utf8')), {
    at: '2026-01-02T03:04:05.000Z',
    author: 'factory',
    text: 'Ready',
    file: 'A-1-plan.md',
  });
});

for (const name of ['../plan.md', '/tmp/plan.md', 'a/b.md', '..', '', 'a\\b.md', 'A-1.jsonl']) {
  test(`refuses a file called ${JSON.stringify(name)} and writes nothing`, async (t) => {
    const { root, notesDir, source } = setup(t, { 'A-1.md': text('A-1') });
    await assert.rejects(source.comment('A-1', 'factory', 'Ready', { name, text: 'x' }), /name/);
    assert.equal(existsSync(path.join(notesDir, 'A-1.jsonl')), false);
    assert.equal(existsSync(path.join(root, 'plan.md')), false);
  });
}
