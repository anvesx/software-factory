import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { setTimeout } from 'node:timers/promises';
import { tempDir } from '#packages/test-kit/repo.ts';
import { run, sh } from './probe.ts';

const alive = (pid: number) => {
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
};

test("a parent's environment secret is not visible", async () => {
  const cwd = await tempDir();
  process.env.FACTORY_TEST_SECRET = 'hunter2';
  const { output } = await run({ cwd, command: '/usr/bin/env' });
  const names = output
    .trim()
    .split('\n')
    .map((line) => line.split('=')[0]);
  assert.deepEqual(names.sort(), ['HOME', 'LANG', 'PATH', 'TMPDIR']);
  assert.match(execFileSync('/usr/bin/env', { encoding: 'utf8' }), /hunter2/);
  delete process.env.FACTORY_TEST_SECRET;
});

test('a command that starts a child and never ends is stopped with its child', async () => {
  const cwd = await tempDir();
  const result = await run({ cwd, timeoutMs: 1500, ...sh('sleep 30 & echo $!; wait') });
  assert.deepEqual([result.exitCode, result.timedOut], [null, true]);
  await setTimeout(200);
  assert.equal(alive(Number(result.output)), false);

  const quick = await run({ cwd, timeoutMs: 1500, ...sh('sleep 0.1 & wait; echo done') });
  assert.deepEqual(quick, { exitCode: 0, output: 'done\n', timedOut: false });
});

test('a child left behind by a finished command is stopped too', async () => {
  const cwd = await tempDir();
  const { output, timedOut } = await run({ cwd, ...sh('sleep 30 >/dev/null 2>&1 & echo $!') });
  assert.equal(timedOut, false);
  await setTimeout(200);
  assert.equal(alive(Number(output)), false);
});

test('a failing command gives its exit code and its output', async () => {
  const cwd = await tempDir();
  const result = await run({ cwd, ...sh('echo out; echo err >&2; exit 3') });
  assert.deepEqual(result, { exitCode: 3, output: 'out\nerr\n', timedOut: false });
});

test('only the end of a long output is kept', async () => {
  const cwd = await tempDir();
  const script = 'process.stdout.write("a".repeat(300000) + "end")';
  const { output } = await run({ cwd, command: process.execPath, args: ['-e', script] });
  assert.equal(output.length, 200_000);
  assert.match(output, /aend$/);
});
