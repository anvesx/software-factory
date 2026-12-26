/** Text that was not fully checked is an error, so the ticket waits and never passes. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Answer, answer, fakeArmor, skipped, TOKEN } from './fake-armor.ts';
import { ModelArmorFailed, modelArmor } from './model-armor.ts';

const TEXT = 'password=hunter2';
const failed = (error: unknown) => {
  assert.ok(error instanceof ModelArmorFailed, String(error));
  // The error becomes the note of a paused run, which people read.
  assert.ok(!String(error).includes(TOKEN), 'the error repeats the token');
  assert.ok(!String(error).includes('hunter2'), 'the error repeats the ticket text');
  return true;
};

const unchecked: [string, Answer][] = [
  ['the service does not answer', () => new Promise(() => {})],
  ['the service cannot be reached', async () => Promise.reject(new TypeError(TOKEN))],
  ['the service refuses', async () => new Response(`${TOKEN} ${TEXT}`, { status: 429 })],
  ['the answer is not JSON', async () => new Response(`<html>${TEXT}`)],
  ['the answer is null', async () => Response.json(null)],
  ['the answer has no result', async () => Response.json({})],
  ['some filters failed', answer({ invocationResult: 'PARTIAL' })],
  ['every filter failed', answer({ invocationResult: 'FAILURE' })],
  ['the invocation result is missing', answer({ invocationResult: undefined })],
  ['the match state is missing', answer({ filterMatchState: undefined })],
  ['the match state is new to us', answer({ filterMatchState: 'SOMETHING_NEW' })],
  ['no filter ran', answer({ filterResults: {} })],
  ['the filter results are missing', answer({ filterResults: undefined })],
  ['the text was too long for one filter', answer({}, { rai: { raiFilterResult: skipped } })],
  [
    'the text was too long for a nested filter',
    answer({}, { sdp: { sdpFilterResult: { inspectResult: skipped } } }),
  ],
  ['one filter reports nothing', answer({}, { sdp: {} })],
];

for (const [when, reply] of unchecked) {
  test(`The check fails when ${when}`, async () => {
    await assert.rejects(fakeArmor(reply).filter.check(TEXT), failed);
  });
}

test('A template name that is not one is refused at the start', () => {
  const rest = { token: async () => TOKEN, fetch: globalThis.fetch, timeoutMs: 50 };
  // The place in the name becomes part of the host, so it must not be able to change it.
  for (const place of ['', 'evil.com/', 'a.b', 'x@evil.com']) {
    const template = `projects/p/locations/${place}/templates/t`;
    assert.throws(() => modelArmor({ ...rest, template }), failed);
  }
  assert.throws(() => modelArmor({ ...rest, template: 'tickets' }), failed);
});
