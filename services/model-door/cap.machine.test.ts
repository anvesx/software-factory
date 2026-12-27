/** The daily limit: what is set aside before a call, and what is counted after it. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { capped, FLASH, REAL_COST, USED } from './cap-rig.ts';

const answer = () => Response.json(USED);

test('a call over the limit is refused with the reason, and Google is never contacted', async (t) => {
  const { ask, record, seen } = await capped(t, answer, { limit: 0 });
  const refused = await ask();
  assert.equal(refused.status, 403);
  assert.match(
    await refused.text(),
    /^The Gemini limit of \$0\.00 for today .*GEMINI_DAILY_LIMIT_USD/,
  );
  assert.deepEqual(seen, { google: 0, tokens: 0 });
  assert.deepEqual(record.refused, [FLASH]);
});

test('a finished call is counted at its real cost, not at the worst case set aside', async (t) => {
  const { ask, record } = await capped(t, answer);
  assert.deepEqual(await (await ask()).json(), USED);
  assert.equal(record.calls.length, 1);
  assert.equal(record.calls[0]?.model, FLASH);
  assert.ok((record.calls[0]?.held ?? 0) > REAL_COST);
  assert.equal(record.calls[0]?.real, REAL_COST);
});

test('a small answer size in the request sets less money aside', async (t) => {
  const { ask, record } = await capped(t, answer);
  await (await ask()).text();
  const body = JSON.stringify({ generationConfig: { maxOutputTokens: 10 } });
  await (await ask(FLASH, { body })).text();
  assert.ok((record.calls[1]?.held ?? 0) < (record.calls[0]?.held ?? 0));
});

test('a streamed answer arrives piece by piece and is counted when it ends', async (t) => {
  const pieces = new TransformStream<Uint8Array, Uint8Array>();
  const writer = pieces.writable.getWriter();
  const { ask, record } = await capped(t, () => new Response(pieces.readable));
  const asked = ask();
  await writer.write(Buffer.from('data: {"first":1}\r\n\r\n'));
  const reader = (await asked).body?.getReader();
  const first = await reader?.read();
  assert.match(Buffer.from(first?.value ?? []).toString(), /first/);
  assert.equal(record.calls[0]?.real, null);
  await writer.write(Buffer.from(`data: ${JSON.stringify(USED)}\r\n\r\n`));
  await writer.close();
  while (!(await reader?.read())?.done);
  assert.equal(record.calls[0]?.real, REAL_COST);
});

test('calls at the same moment cannot pass the limit together', async (t) => {
  const { ask, record, seen } = await capped(t, answer, { limit: 700_000 });
  const answers = await Promise.all([ask(), ask(), ask()]);
  const passed = answers.filter((one) => one.status === 200).length;
  assert.equal(seen.google, passed);
  assert.ok(passed >= 1);
  assert.ok(record.used() <= 700_000);
});

test('a call that is sent again with a new token is set aside once', async (t) => {
  const google = (call: number) => (call === 1 ? new Response('', { status: 401 }) : answer());
  const { ask, record, seen } = await capped(t, google);
  await (await ask()).text();
  assert.equal(seen.google, 2);
  assert.equal(record.calls.length, 1);
  assert.equal(record.calls[0]?.real, REAL_COST);
});

for (const model of ['gemini-9-new', 'constructor']) {
  test(`${model} has no known price, so it is refused`, async (t) => {
    const { ask, record, seen } = await capped(t, answer);
    const refused = await ask(model);
    assert.equal(refused.status, 403);
    assert.match(await refused.text(), new RegExp(`${model}.*price`));
    assert.equal(seen.google + record.calls.length, 0);
  });
}
