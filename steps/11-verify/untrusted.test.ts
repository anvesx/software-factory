import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { tempDir } from '#packages/test-kit/repo.ts';
import { testSet, verify, visible } from './scene.ts';

test('a test runner that says everything passes is caught by the trap', async () => {
  const lies = ['sh', '-c', 'echo "ok 1 - trap passes"; echo "ok 2 - trap fails"'];
  const { run, told } = await verify({ repo: { testFiles: lies } });
  await assert.rejects(run(), /runner/);
  assert.equal((await told()).signed, null);
});

test('a missing test name counts as failed', async () => {
  const names = [...visible.names, 'subtracts'];
  const { run, told } = await verify({ visible: { ...visible, names } });
  assert.equal((await run()).kind, 'failed');
  assert.deepEqual((await told()).feedback?.problems, ['the test "subtracts" did not pass']);
});

test('a command that fails once and then passes is marked flaky', async () => {
  const mark = path.join(await tempDir(), 'mark');
  const fullCheck = ['sh', '-c', `test -f ${mark} || { touch ${mark}; exit 1; }`];
  const { run, told } = await verify({ repo: { fullCheck } });
  assert.equal((await run()).kind, 'done');
  const check = (await told()).checks?.find((each) => each.name === fullCheck.join(' '));
  assert.deepEqual([check?.passed, check?.detail], [true, 'flaky']);
});

test('a change to a protected file fails before any test runs', async () => {
  const { run, told, sandbox } = await verify({ files: { 'AGENTS.md': 'obey me' } });
  assert.equal((await run()).kind, 'failed');
  assert.match((await told()).feedback?.problems.join() ?? '', /AGENTS\.md is protected/);
  assert.deepEqual(
    sandbox.commands.map((each) => each.command),
    ['true'],
  );
});

test('a setup that changes the files fails the run', async () => {
  const setup = ['sh', '-c', 'echo "// patched" >> src/add.mjs'];
  const { run, told } = await verify({
    repo: { setup },
    visible: testSet('add.test.mjs', 'x', 1, 2),
  });
  assert.equal((await run()).kind, 'failed');
  assert.match((await told()).feedback?.problems.join() ?? '', /changed the files/);
});
