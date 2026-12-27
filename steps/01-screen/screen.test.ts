import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TextFilter } from '#contracts/ports/guards/text-filter.ts';
import { ticketHash } from '#packages/fingerprint/hashes.ts';
import { sampleContext, sampleRun, sampleTicket } from '#packages/test-kit/samples.ts';
import { screenStep } from './screen.ts';

const SECRET = 'sk-hidden-123';
const filter: TextFilter = {
  check: async (text) => (text.includes(SECRET) ? [{ rule: 'api-key', excerpt: SECRET }] : []),
};
const step = screenStep({ starters: async () => ['asha'], filter });

const ashas = (parts: Parameters<typeof sampleContext>[0] = {}) =>
  sampleContext({ ...parts, run: sampleRun({ ownerId: 'asha' }) });

test('a run by a listed person with clean text passes, and the record holds the ticket hash', async () => {
  const context = ashas();
  assert.equal((await step(context)).kind, 'done');
  assert.deepEqual(await context.evidence.all('screen-result'), [
    { textHash: ticketHash(context.ticket) },
  ]);
});

test('a card written by someone without an account passes when a listed person runs it', async () => {
  const context = ashas({ ticket: sampleTicket({ requester: 'pulse:Client Person' }) });
  assert.equal((await step(context)).kind, 'done');
});

for (const ownerId of ['mallory', null]) {
  test(`a run started by ${ownerId ?? 'nobody'} fails and leaves no record`, async () => {
    const context = sampleContext({ run: sampleRun({ ownerId }) });
    const result = await step(context);
    assert(result.kind === 'failed');
    assert.match(result.reason, /may not start work/);
    assert.deepEqual(await context.evidence.all('screen-result'), []);
  });
}

for (const part of ['title', 'body'] as const) {
  test(`a finding in the ${part} fails, and the reason holds the rule and not the secret`, async () => {
    const context = ashas({ ticket: sampleTicket({ [part]: `Use ${SECRET}` }) });
    const result = await step(context);
    assert(result.kind === 'failed');
    assert.match(result.reason, /api-key/);
    assert.doesNotMatch(result.reason, new RegExp(SECRET));
    assert.deepEqual(await context.evidence.all('screen-result'), []);
  });
}

test('a second run adds nothing', async () => {
  const context = ashas();
  await step(context);
  assert.equal((await step(context)).kind, 'done');
  assert.equal((await context.evidence.all('screen-result')).length, 1);
});

test('a person who lost their role between two runs is refused in the second', async () => {
  let people = ['asha'];
  const live = screenStep({ starters: async () => people, filter });
  assert.equal((await live(ashas())).kind, 'done');
  people = [];
  assert.equal((await live(ashas())).kind, 'failed');
});
