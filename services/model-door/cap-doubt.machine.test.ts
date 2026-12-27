/** The daily limit in odd cases: a caller that leaves, a split count, and errors nobody expected. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as pause } from 'node:timers/promises';
import { capped, REAL_COST, USED } from './cap-rig.ts';

test('a caller that leaves in the middle of an answer keeps the full amount counted', async (t) => {
  let stopped = false;
  const google = new ReadableStream({
    start: (stream) => stream.enqueue(Buffer.from(`data: ${JSON.stringify(USED)}\n\n`)),
    cancel: () => {
      stopped = true;
    },
  });
  const { ask, record } = await capped(t, () => new Response(google));
  const caller = new AbortController();
  const answer = await ask(undefined, { signal: caller.signal });
  await answer.body?.getReader().read();
  caller.abort();
  for (let tries = 0; tries < 100 && !stopped; tries += 1) await pause(10);
  assert.equal(stopped, true, 'the door stops reading from Google');
  assert.equal(record.calls[0]?.real, null);
});

test('letters and counts cut in two by the network arrive whole and are counted', async (t) => {
  const whole = Buffer.from(`data: ${JSON.stringify({ text: 'नमस्ते 🙂', ...USED })}\n\n`);
  const google = new ReadableStream({
    start: (stream) => {
      for (const byte of whole) stream.enqueue(Uint8Array.of(byte));
      stream.close();
    },
  });
  const { ask, record } = await capped(t, () => new Response(google));
  assert.equal(await (await ask()).text(), whole.toString());
  assert.equal(record.calls[0]?.real, REAL_COST);
});

test('a redirect is not an answer, so nothing is counted', async (t) => {
  const { ask, record } = await capped(t, () => new Response(null, { status: 300 }));
  assert.equal((await ask()).status, 300);
  assert.equal(record.calls[0]?.real, 0);
});

for (const error of [new Error('fetch failed'), new TypeError('other'), new Error('other')]) {
  test(`${error} says nothing about the charge, so the full amount stays`, async (t) => {
    Object.assign(error, { cause: { code: 'ECONNREFUSED' } });
    const { ask, record } = await capped(t, () => Promise.reject(error));
    assert.equal((await ask()).status, 502);
    assert.equal(record.calls[0]?.real, null);
  });
}
