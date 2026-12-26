/** Keeping an answer for a while, so that the same question is not asked every second. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { remember } from './remember.ts';

function counted() {
  const clock = { now: 0 };
  let made = 0;
  const keep = remember<string>({ keepMs: 1000, now: () => clock.now });
  const ask = (key: string) => keep(key, async () => `${key}${++made}`);
  return { clock, keep, ask };
}

test('an answer is kept until its time is over', async () => {
  const { clock, ask } = counted();
  assert.equal(await ask('a'), 'a1');
  clock.now = 999;
  assert.equal(await ask('a'), 'a1');
  clock.now = 1000;
  assert.equal(await ask('a'), 'a2');
});

test('each key has its own answer', async () => {
  const { ask } = counted();
  assert.deepEqual([await ask('a'), await ask('b'), await ask('a')], ['a1', 'b2', 'a1']);
});

test('two callers at once share one question', async () => {
  const { ask } = counted();
  assert.deepEqual(await Promise.all([ask('a'), ask('a')]), ['a1', 'a1']);
});

test('a failure is not kept', async () => {
  const { keep, ask } = counted();
  const failing = keep('a', async () => {
    throw new Error('no network');
  });
  await assert.rejects(failing, /no network/);
  assert.equal(await ask('a'), 'a1');
});

test('old answers are dropped, so the memory does not grow for ever', async () => {
  const { clock, keep, ask } = counted();
  await ask('a');
  await ask('b');
  clock.now = 5000;
  await ask('c');
  assert.equal(keep.size(), 1);
});
