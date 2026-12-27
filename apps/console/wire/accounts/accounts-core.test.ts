/** The Connectors page says "the factory can take tickets" only from systems marked as needed. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PULSE, page } from './accounts-rig.ts';

const neededAndOff = (conns: Awaited<ReturnType<typeof page>>['conns']) =>
  conns.filter((one) => one.core && one.status === 'off').map((one) => one.id);

test('with nothing connected, the tracker and the code host are what is missing', async () => {
  const { conns } = await page('requester', { pulse: null });
  assert.deepEqual(neededAndOff(conns), ['tracker', 'code']);
});

test('with the tracker connected, only the code host is missing', async () => {
  const { conns } = await page('requester', { pulse: PULSE });
  assert.deepEqual(neededAndOff(conns), ['code']);
});

test('a system the factory does not use is never called missing', async () => {
  const { conns } = await page('requester', { pulse: null });
  assert.equal(conns.find((one) => one.id === 'chat')?.core, undefined);
});
