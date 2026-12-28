/** The open questions of a thread are the run's own, never the person's messages. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ChatDeps } from '../routes.ts';
import { timeline } from '../timeline.ts';

const me = { id: 'u1', email: 'owner@factory.local', role: 'owner' } as never;

function depsFor(state: string): ChatDeps {
  const run = { id: 'r1', state, waitingFor: null };
  const evidence = { all: async () => [] };
  return {
    customerId: 'c1',
    folders: { thread: async () => ({ runId: 'r1' }) },
    store: {
      get: async () => run,
      events: async () => [{ note: 'old' }, { note: 'Which file?\n\nWhich branch?' }],
      evidence: () => evidence,
    },
    messages: { latest: async () => [] },
    planHash: async () => 'hash',
    remarksOn: async () => ({ chat: [{ author: 'me', text: 'my question' }], answering: false }),
    allows: () => true,
  } as unknown as ChatDeps;
}

test('a run that needs input asks one question per line of its newest note', async () => {
  const reply = await timeline(depsFor('needs-input'), me, 't1', {});
  assert.deepEqual(reply.asking, ['Which file?', 'Which branch?']);
});

test('a run that needs nothing asks nothing', async () => {
  const reply = await timeline(depsFor('planning'), me, 't1', {});
  assert.deepEqual(reply.asking, []);
});
