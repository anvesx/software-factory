// Shows that stopping a test run that has just ended by itself is no error.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';
import { stopGroup } from './clean-up.ts';

test('a run that has just ended can still be stopped', async () => {
  const child = spawn(process.execPath, ['--version'], { detached: true, stdio: 'ignore' });
  const group = child.pid;
  assert.ok(group);
  // While this waits, node cannot take note that the child ended, so it stays listed.
  spawnSync('sleep', ['1']);
  stopGroup(group);
  await once(child, 'exit');
  stopGroup(group);
});
