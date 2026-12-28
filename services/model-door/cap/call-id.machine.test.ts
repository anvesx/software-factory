/** A model-door call keeps its agent-call id, token counts, and refusal boundary. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { capped, USED } from './cap-rig.ts';

const answer = () => Response.json(USED);

test('a UUID in the path reaches spending, Google and token settlement', async (t) => {
  const { ask, record, seen, urls } = await capped(t, answer);
  const callId = randomUUID();
  await (await ask(undefined, {}, callId)).text();
  assert.equal(record.calls[0]?.callId, callId);
  assert.equal(record.calls[0]?.inputTokens, 100);
  assert.equal(record.calls[0]?.outputTokens, 10);
  assert.equal(seen.google, 1);
  assert.doesNotMatch(urls[0] ?? '', new RegExp(callId));
});

test('a non-UUID call id is refused before spending or Google', async (t) => {
  const { ask, record, seen } = await capped(t, answer);
  assert.equal((await ask(undefined, {}, 'not-an-id')).status, 403);
  assert.equal(record.calls.length, 0);
  assert.equal(seen.google, 0);
});

test('a failed reserve answers 503 and sends nothing to Google', async (t) => {
  const reserve = async () => Promise.reject(new Error('unknown agent call'));
  const { ask, seen } = await capped(t, answer, { spending: { reserve } });
  const response = await ask(undefined, {}, randomUUID());
  assert.equal(response.status, 503);
  assert.equal(seen.google, 0);
});

test('a free answer settles money and tokens to zero', async (t) => {
  const { ask, record } = await capped(t, () => new Response('no', { status: 500 }));
  await (await ask(undefined, {}, randomUUID())).text();
  assert.equal(record.calls[0]?.real, 0);
  assert.equal(record.calls[0]?.inputTokens, 0);
  assert.equal(record.calls[0]?.outputTokens, 0);
});
