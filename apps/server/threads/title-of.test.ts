import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { titleOf } from './title-of.ts';

const sourceDir = fileURLToPath(new URL('../../../', import.meta.url));
const dataDir = mkdtempSync(path.join(tmpdir(), 'title-of-'));
const gone = async () => {
  throw new Error('board gone');
};
const parts = {
  worlds: { full: gone },
  settings: { sourceDir, dataDir, repo: { name: 'factory' } },
};
const ask = (repo: string) => titleOf(parts as never, { repo, ticketId: 'V1-043' } as never);

test('a run whose board is gone still gets its ticket title', async () => {
  assert.equal(await ask('factory'), 'Refuse live Stripe keys in a ticket');
});

test('another repo never borrows this checkout’s ticket titles', async () => {
  await assert.rejects(ask('someone/else'), /board gone/);
});
