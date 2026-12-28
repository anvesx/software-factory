/** Proves a Pulse that refuses, breaks or is silent gives a clear error without the token. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inspect } from 'node:util';
import { PulseFailed } from './client/api.ts';
import { card, TOKEN } from './fake-card.ts';
import { connect } from './fake-pulse.ts';

const failed = (status: number, words: RegExp) => (error: unknown) =>
  error instanceof PulseFailed &&
  error.status === status &&
  words.test(error.message) &&
  !inspect(error, { depth: 9 }).includes(TOKEN);

const answers: [what: string, status: number, body: string, words: RegExp][] = [
  ['a refused token', 401, `{"error":"Invalid token ${TOKEN}"}`, /401.*Invalid token \*\*\*/],
  ['a server error', 500, '{"error":"boom"}', /500.*boom/],
  ['a redirect', 302, '', /302/],
  ['a page instead of data', 200, `<html>${TOKEN}</html>`, /not JSON/],
  ['data without cards', 200, '{"tasks":[]}', /no list of cards/],
  ['a card without a title', 200, '{"items":[{"id":"x"}]}', /not in the expected shape/],
];
for (const [what, status, body, words] of answers) {
  test(`${what} is a clear error, and the next question asks Pulse again`, async (t) => {
    const { source, state } = await connect(t, [card('A-1')]);
    state.broken = { status, body };
    await assert.rejects(source.get('A-1'), failed(status, words));
    state.broken = undefined;
    assert.equal((await source.get('A-1')).id, 'A-1');
  });
}

test('a Pulse that does not answer is a clear error', async (t) => {
  const { source, stop } = await connect(t, [card('A-1')]);
  await stop();
  await assert.rejects(source.list(), failed(0, /no answer/));
});

test('a refused write is an error, not a success', async (t) => {
  const { source, state } = await connect(t, [card('A-1')]);
  await source.get('A-1');
  state.broken = { status: 403, body: '{"error":"Forbidden"}' };
  await assert.rejects(source.close('A-1'), failed(403, /Forbidden/));
  await assert.rejects(source.comment('A-1', 'ana', 'hi'), failed(403, /Forbidden/));
});

test('a list Pulse has cut short is refused, since a missing card looks like no card', async (t) => {
  const { source } = await connect(
    t,
    Array.from({ length: 2000 }, (_, at) => card(`A-${at}`)),
  );
  await assert.rejects(source.list(), failed(200, /2000/));
});

test('two cards with one ticket id are refused, not picked from', async (t) => {
  const { source } = await connect(t, [card('A-1'), card('A-1', {}, { id: 'other' })]);
  await assert.rejects(source.get('A-1'), /A-1.*2 cards/);
  assert.deepEqual(await source.list(), []);
});
