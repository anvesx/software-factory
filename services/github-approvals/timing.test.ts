/** When GitHub is asked, and what happens when it fails. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rig } from './rig.ts';
import { review } from './rig-people.ts';

test('GitHub is asked at once, and then every ten seconds', async () => {
  const it = await rig();
  await it.watcher.tick();
  await it.later(9_999);
  assert.equal(it.github.asked.length, 1);
  await it.later(1);
  assert.equal(it.github.asked.length, 2);
});

test('ticks that overlap ask once', async () => {
  const it = await rig();
  await Promise.all([it.watcher.tick(), it.watcher.tick()]);
  assert.equal(it.github.asked.length, 1);
});

test('only a run that waits for the merge approval and has a pull request is looked at', async () => {
  const it = await rig();
  const run = await it.store.get('run-1');
  assert.ok(run);
  await it.store.save(run, { ...run, waitingFor: null }, 'factory', 'Went on');
  await it.later();
  assert.deepEqual(it.github.asked, []);
  await it.add('run-2', { opened: false });
  await it.later();
  assert.deepEqual([it.github.asked, it.logged], [[], []]);
});

test('a failure is logged, holds up no other run, and is tried again after a minute', async () => {
  const it = await rig();
  await it.add('run-2');
  it.github.reviews = [review(1)];
  it.github.broken = 'run-1';
  await it.later();
  assert.deepEqual([await it.waits('run-1'), await it.waits('run-2')], [true, false]);
  assert.equal(it.logged.length, 1);
  assert.match(it.logged[0] ?? '', /run-1.*GitHub is down/);
  it.github.broken = '';
  await it.later(59_999);
  assert.equal(await it.waits('run-1'), true);
  await it.later(1);
  assert.equal(await it.waits('run-1'), false);
});

test('an approval given on the page at the same moment is not an error', async () => {
  const it = await rig();
  it.github.reviews = [review(1)];
  it.github.during = async () => {
    const run = await it.store.get('run-1');
    assert.ok(run);
    await it.store.save(run, { ...run, waitingFor: null }, 'omar@example.com', 'Merge approved');
  };
  await it.later();
  assert.deepEqual([await it.waits(), it.logged, it.comments], [false, [], []]);
});
