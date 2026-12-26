/** Tests the ticket-size step's path limits and idempotent evidence. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sampleContext, sampleRepo, sampleTicket } from '#packages/test-kit/samples.ts';
import { sizeStep } from './size.ts';

test('a ticket with two folders passes and records its limits', async () => {
  const context = sampleContext({ ticket: sampleTicket({ allowedPaths: ['apps', 'packages'] }) });
  const result = await sizeStep({ maxFiles: 2, maxAttempts: 3 })(context);
  assert.equal(result.kind, 'done');
  assert.deepEqual(await context.evidence.latest('size'), { filesExpected: 2, maxAttempts: 3 });
});

test('a ticket without paths fails and says to add paths', async () => {
  const context = sampleContext({ ticket: sampleTicket({ allowedPaths: [] }) });
  const result = await sizeStep({ maxFiles: 2, maxAttempts: 3 })(context);
  assert.equal(result.kind, 'failed');
  if (result.kind === 'failed') assert.match(result.reason, /paths/i);
});

test('a parent, absolute, or root path fails', async () => {
  for (const path of ['..', '/etc', '.', '', 'src/../x']) {
    const result = await sizeStep({ maxFiles: 2, maxAttempts: 3 })(
      sampleContext({ ticket: sampleTicket({ allowedPaths: [path] }) }),
    );
    assert.equal(result.kind, 'failed');
  }
});

test('a ticket that may only change protected files fails', async () => {
  const repo = sampleRepo({ protectedPaths: ['private'] });
  const context = sampleContext({ repo, ticket: sampleTicket({ allowedPaths: ['private'] }) });
  const step = sizeStep({ maxFiles: 2, maxAttempts: 3 });
  assert.equal((await step(context)).kind, 'failed');
  const mixed = sampleTicket({ allowedPaths: ['private', 'src'] });
  assert.equal((await step(sampleContext({ repo, ticket: mixed }))).kind, 'done');
});

test('one path over the limit fails with split this ticket and exactly the limit passes', async () => {
  const step = sizeStep({ maxFiles: 2, maxAttempts: 3 });
  const over = await step(
    sampleContext({ ticket: sampleTicket({ allowedPaths: ['a', 'b', 'c'] }) }),
  );
  assert.equal(over.kind, 'failed');
  if (over.kind === 'failed') assert.match(over.reason, /split this ticket/);
  const within = await step(sampleContext({ ticket: sampleTicket({ allowedPaths: ['a', 'b'] }) }));
  assert.equal(within.kind, 'done');
});

test('a second run adds no second size record', async () => {
  const context = sampleContext({ ticket: sampleTicket({ allowedPaths: ['apps'] }) });
  const step = sizeStep({ maxFiles: 2, maxAttempts: 3 });
  await step(context);
  await step(context);
  assert.equal((await context.evidence.all('size')).length, 1);
});
