/** The daily limit when something breaks: free calls cost nothing, doubtful calls stay counted. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { capped, USED } from './cap-rig.ts';

const failed = (code: string) => () => {
  throw new TypeError('fetch failed', { cause: Object.assign(new Error(code), { code }) });
};

for (const status of [400, 429, 500, 503]) {
  test(`Google answering ${status} is not charged, so nothing is counted`, async (t) => {
    const { ask, record } = await capped(t, () => new Response('no', { status }));
    const answer = await ask();
    assert.equal(answer.status, status);
    assert.equal(await answer.text(), 'no');
    assert.equal(record.calls[0]?.real, 0);
  });
}

test('a login that fails never reached Google, so nothing is counted', async (t) => {
  const token = async () => Promise.reject(new Error('signed out'));
  const { ask, record } = await capped(t, () => Response.json(USED), { token });
  const answer = await ask();
  assert.equal(await answer.text(), 'Run gcloud auth login, then try again.');
  assert.equal(record.calls[0]?.real, 0);
});

for (const code of ['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN']) {
  test(`${code} means no connection was made, so nothing is counted`, async (t) => {
    const { ask, record } = await capped(t, failed(code));
    assert.equal((await ask()).status, 502);
    assert.equal(record.calls[0]?.real, 0);
  });
}

test('a connection lost after sending may be charged, so the full amount stays', async (t) => {
  const { ask, record } = await capped(t, failed('ECONNRESET'));
  assert.equal((await ask()).status, 502);
  assert.equal(record.calls[0]?.real, null);
});

test('an answer without token counts keeps the full amount', async (t) => {
  const { ask, record } = await capped(t, () => Response.json({ candidates: [] }));
  assert.equal((await ask()).status, 200);
  assert.equal(record.calls[0]?.real, null);
});

test('an answer that breaks off keeps the full amount', async (t) => {
  let pulls = 0;
  const pull = (stream: ReadableStreamDefaultController) => {
    pulls += 1;
    if (pulls > 1) return stream.error(new Error('gone'));
    stream.enqueue(Buffer.from(`data: ${JSON.stringify(USED)}\n\n`));
  };
  const { ask, record } = await capped(t, () => new Response(new ReadableStream({ pull })));
  await assert.rejects(async () => (await ask()).text());
  assert.equal(record.calls[0]?.real, null);
});

test('when the record cannot be read, no call is made', async (t) => {
  const reserve = async () => Promise.reject(new Error('password=hunter2'));
  const { ask, seen } = await capped(t, () => Response.json(USED), { spending: { reserve } });
  const answer = await ask();
  assert.equal(answer.status, 503);
  const text = await answer.text();
  assert.match(text, /spending record could not be read/);
  assert.doesNotMatch(text, /hunter2/);
  assert.equal(seen.google, 0);
});

test('when the real cost cannot be saved, the answer still arrives whole', async (t) => {
  const settle = async () => Promise.reject(new Error('database gone'));
  const { ask } = await capped(t, () => Response.json(USED), { spending: { settle } });
  assert.deepEqual(await (await ask()).json(), USED);
  const refused = await capped(t, () => new Response('no', { status: 500 }), {
    spending: { settle },
  });
  assert.equal(await (await refused.ask()).text(), 'no');
});
