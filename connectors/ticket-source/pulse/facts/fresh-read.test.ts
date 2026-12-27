/** Proves a run never starts from a card as it was before the run asked. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { board } from '../cards/board.ts';
import type { Api } from '../client/api.ts';

test('a fresh read waits for a question already sent, then asks its own', async () => {
  const answers: ((status: string) => void)[] = [];
  const api: Api = () =>
    new Promise((done) => {
      const one = { id: '1', title: 'A-1', description: null, creator: null };
      answers.push((status) => done({ items: [{ ...one, status }] }));
    });
  const cards = board(api, 'project-1', () => 0);
  const list = cards.recent();
  const runs = [cards.fresh(), cards.fresh()];
  answers[0]?.('NOT_STARTED');
  assert.equal((await list)[0]?.status, 'NOT_STARTED');
  while (answers.length < 2) await new Promise(setImmediate);
  answers[1]?.('IN_PROGRESS');
  for (const run of runs) assert.equal((await run)[0]?.status, 'IN_PROGRESS');
  assert.equal(answers.length, 2);
});
