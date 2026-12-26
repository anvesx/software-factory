/** Looks follow each other, never overlap, and stop cleanly. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { watched } from './fixtures.ts';
import { startWatcher } from './start-watcher.ts';

test('looks never overlap, and stop waits for the one in progress', { timeout: 5000 }, async () => {
  const { deps } = watched();
  let running = 0;
  let most = 0;
  let looks = 0;
  deps.connections = async () => {
    looks++;
    most = Math.max(most, ++running);
    await wait(30);
    running--;
    return [];
  };
  const stop = startWatcher(deps, { everyMs: 5 });
  while (looks < 3) await wait(5);
  await stop();
  assert.equal(running, 0);
  assert.equal(most, 1);
  const before = looks;
  await wait(60);
  assert.equal(looks, before);
});

test('a look that fails is logged and the next one still happens', { timeout: 5000 }, async () => {
  const { deps, logged } = watched();
  let looks = 0;
  deps.connections = async () => {
    if (++looks === 1) throw new Error('the database is restarting');
    return [];
  };
  const stop = startWatcher(deps, { everyMs: 5 });
  while (looks < 3) await wait(5);
  await stop();
  assert.match(logged.join('\n'), /the database is restarting/);
});

test('stop between two looks does not wait for the next', { timeout: 5000 }, async () => {
  const { deps } = watched();
  let looks = 0;
  deps.connections = async () => {
    looks++;
    return [];
  };
  const stop = startWatcher(deps, { everyMs: 60_000 });
  while (looks < 1) await wait(5);
  await stop();
  assert.equal(looks, 1, 'the first look happens at once');
});
