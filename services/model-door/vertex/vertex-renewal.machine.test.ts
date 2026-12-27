/** What the door says when Google rejects the token and gcloud cannot give a new one. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { memorySpending } from '../cap/spending-rig.ts';
import { startModelDoor } from '../model-door.ts';

test('a rejected token that cannot be renewed says to sign in again', async (t) => {
  const door = await startModelDoor({
    allowedHosts: [],
    port: 0,
    log: () => {
      // This test asserts token renewal, not connection records.
    },
    google: {
      project: 'p1',
      location: 'global',
      spending: memorySpending(),
      token: async (fresh) => {
        if (fresh) throw new Error('gcloud: login expired');
        return 'old-token';
      },
      fetch: async () => new Response('rejected', { status: 401 }),
    },
  });
  t.after(() => door.close());
  const url = `http://127.0.0.1:${door.port}/gemini/v1beta/models/gemini-3.5-flash:generateContent`;
  const answer = await fetch(url, { method: 'POST', body: '{}' });
  assert.equal(answer.status, 502);
  assert.equal(await answer.text(), 'Run gcloud auth login, then try again.');
});
