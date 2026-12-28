/** Trace call summaries cannot leak prompt or failure text, including planned calls. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MemoryEvidence } from '#packages/test-kit/fakes.ts';
import { callsFor } from './calls.ts';

const admin = { id: 'a', email: 'admin@x.test', name: 'Admin', role: 'admin' as const };

test('call cards expose only a boolean failure and hide a planned prompt from its requester', async () => {
  const cards = await callsFor(
    { me: admin, requester: admin.email, allows: () => true },
    new MemoryEvidence(),
    [
      {
        id: 'call',
        stage: 'planned',
        worker: 'reader',
        models: ['gemini'],
        prompt: 'SENTINEL PROMPT',
        at: new Date('2026-01-01T00:00:00.000Z'),
        tookMs: 4,
        failed: 'SENTINEL FAILURE',
        micros: 1,
        estimatedMicros: 0,
        inputTokens: 0,
        outputTokens: 0,
        callsWithoutTokens: 1,
      },
    ],
  );
  const call = cards.get('spec')?.[0];
  assert.deepEqual(
    call && { prompt: call.prompt, failed: call.failed, inputTokens: call.inputTokens },
    { prompt: 'hidden', failed: true, inputTokens: null },
  );
  assert.doesNotMatch(JSON.stringify(call), /SENTINEL/);
});
