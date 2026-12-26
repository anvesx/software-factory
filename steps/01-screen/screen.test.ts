import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TextFilter } from '#contracts/ports/text-filter.ts';
import { ticketHash } from '#packages/fingerprint/hashes.ts';
import { sampleContext, sampleTicket } from '#packages/test-kit/samples.ts';
import { screenStep } from './screen.ts';

const SECRET = 'sk-hidden-123';
const filter: TextFilter = {
  check: async (text) => (text.includes(SECRET) ? [{ rule: 'api-key', excerpt: SECRET }] : []),
};
const step = screenStep({ requesters: async () => ['Asha@Example.com'], filter });

test('a listed requester with clean text passes, and the record holds the ticket hash', async () => {
  const context = sampleContext({ ticket: sampleTicket({ requester: 'ASHA@example.com' }) });
  assert.equal((await step(context)).kind, 'done');
  assert.deepEqual(await context.evidence.all('screen-result'), [
    { textHash: ticketHash(context.ticket) },
  ]);
});

test('an unlisted requester fails and leaves no record', async () => {
  const context = sampleContext({ ticket: sampleTicket({ requester: 'mallory@example.com' }) });
  const result = await step(context);
  assert(result.kind === 'failed');
  assert.match(result.reason, /mallory@example\.com/);
  assert.deepEqual(await context.evidence.all('screen-result'), []);
});

for (const part of ['title', 'body'] as const) {
  test(`a finding in the ${part} fails, and the reason holds the rule and not the secret`, async () => {
    const context = sampleContext({ ticket: sampleTicket({ [part]: `Use ${SECRET}` }) });
    const result = await step(context);
    assert(result.kind === 'failed');
    assert.match(result.reason, /api-key/);
    assert.doesNotMatch(result.reason, new RegExp(SECRET));
    assert.deepEqual(await context.evidence.all('screen-result'), []);
  });
}

test('a second run adds nothing', async () => {
  const context = sampleContext();
  await step(context);
  assert.equal((await step(context)).kind, 'done');
  assert.equal((await context.evidence.all('screen-result')).length, 1);
});

test('a requester removed between two runs is refused in the second', async () => {
  let people = ['asha@example.com'];
  const live = screenStep({ requesters: async () => people, filter });
  const ticket = sampleTicket({ requester: 'asha@example.com' });
  assert.equal((await live(sampleContext({ ticket }))).kind, 'done');
  people = [];
  assert.equal((await live(sampleContext({ ticket }))).kind, 'failed');
});
