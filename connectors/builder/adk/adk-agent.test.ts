/** What the reading agent asks of the sandbox, and how it reports a worker that fails. */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { AgentFailed } from '#contracts/ports/work/agent.ts';
import type { SandboxResult } from '#contracts/ports/work/sandbox.ts';
import { agentWith, good, task } from './fake-sandbox.ts';

test('the last line is the answer, whatever came before it', async () => {
  const { agent, jobs } = agentWith(good);
  assert.deepEqual(await agent.ask(task), { text: 'hi', worker: 'gemini-flash', tookMs: 0 });
  await agent.ask({ ...task, callId: '3c6b0c2f-502a-4d5d-905d-57a78341ef50' });
  assert.equal(jobs[0]?.baseUrl, 'http://127.0.0.1:1/gemini');
  assert.equal(
    jobs[1]?.baseUrl,
    'http://127.0.0.1:1/gemini/calls/3c6b0c2f-502a-4d5d-905d-57a78341ef50',
  );
});
test('each task gets its own state folder, never the task folder, and it is deleted', async () => {
  const { agent, commands } = agentWith(good);
  await Promise.all([agent.ask(task), agent.ask(task)]);
  const folders = commands.flatMap((command) => command.writable);
  assert.equal(new Set(folders).size, 2);
  assert.ok(!folders.includes('/work'));
  for (const command of commands) {
    assert.equal(command.network, 'model-door');
    assert.equal(command.cwd, '/work');
    assert.equal(command.timeoutMs, 5_000);
    assert.ok(command.args.includes(`HOME=${command.writable[0]}`));
    assert.ok(!command.args.includes('read it'), 'the prompt must not show in the process list');
  }
  assert.deepEqual(folders.filter(existsSync), []);
});
const failures: [string, SandboxResult, RegExp][] = [
  ['times out', { ...good, timedOut: true, exitCode: null }, /timed out/],
  ['exits 1', { exitCode: 1, output: 'boom', timedOut: false }, /exit 1.*boom/],
  ['prints nonsense', { ...good, output: 'not json' }, /not json/],
  ['prints nothing', { ...good, output: '' }, /no answer/],
  ['answers with nothing', { ...good, output: '{"text":""}' }, /no answer/],
  ['names its own error', { ...good, exitCode: 1, output: '{"error":"model said no"}' }, /said no/],
];
for (const [what, result, reason] of failures) {
  test(`a worker that ${what} fails with the reason, and its folder is deleted`, async () => {
    const { agent, commands } = agentWith(result);
    await assert.rejects(agent.ask(task), (error) => {
      return error instanceof AgentFailed && reason.test(error.message);
    });
    assert.deepEqual(commands[0]?.writable.filter(existsSync), []);
  });
}

test('it refuses to edit, and refuses a worker that is not one of its models', async () => {
  const { agent, commands } = agentWith(good);
  await assert.rejects(agent.ask({ ...task, mode: 'edit' }), AgentFailed);
  await assert.rejects(agent.ask({ ...task, worker: 'opus' }), AgentFailed);
  assert.equal(commands.length, 0);
});

test('a failure names the worker that was asked', async () => {
  const { agent } = agentWith({ exitCode: null, output: '', timedOut: true });
  await assert.rejects(agent.ask({ ...task, worker: 'gemini-pro' }), {
    message: 'gemini-pro failed: timed out',
  });
});

test('the worker file is found from any folder', async (t) => {
  const before = process.cwd();
  t.after(() => process.chdir(before));
  process.chdir('/');
  const { agent, commands } = agentWith(good);
  await agent.ask(task);
  assert.ok(existsSync(commands[0]?.args[2] ?? ''));
});

test('a last line that is not an answer is a failure, not a crash', async () => {
  for (const output of ['null', '"text"', '{"text":5}', '[]']) {
    const { agent } = agentWith({ exitCode: 0, output, timedOut: false });
    await assert.rejects(agent.ask(task), AgentFailed);
  }
});
