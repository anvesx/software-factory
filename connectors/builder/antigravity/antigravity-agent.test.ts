/** What the editing agent asks of the sandbox, and how it reports a worker that fails. */
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { AgentFailed, type AgentTask } from '#contracts/ports/agent.ts';
import type { Sandbox, SandboxCommand, SandboxResult } from '#contracts/ports/sandbox.ts';
import { antigravityAgent } from './antigravity-agent.ts';

const models = {
  'gemini-flash': 'flash-model',
  'gemini-pro': 'pro-model',
  'gemini-checker': 'check-model',
};
const task: AgentTask = {
  worker: 'gemini-flash',
  prompt: 'read it',
  cwd: '/work',
  mode: 'edit',
  timeoutMs: 5_000,
};
const good: SandboxResult = { exitCode: 0, output: 'a warning\n{"text":"hi"}\n', timedOut: false };

let nextPort = 5000;
const freePort = async () => nextPort++;
const settings = { doorPort: 1, models, python: '/venv/python', freePort, now: () => 0 };

function agentWith(result: SandboxResult) {
  const commands: SandboxCommand[] = [];
  const sandbox: Sandbox = {
    async run(command) {
      commands.push(command);
      assert.equal(command.writable[0], '/work');
      assert.ok(readdirSync(command.writable[1] ?? '').length > 0);
      return result;
    },
  };
  return { agent: antigravityAgent({ ...settings, sandbox }), commands };
}

test('the last line is the answer, whatever came before it', async () => {
  const { agent } = agentWith(good);
  assert.deepEqual(await agent.ask(task), { text: 'hi', worker: 'gemini-flash', tookMs: 0 });
});

test('it may write to the task folder and its own state folder, which is deleted', async () => {
  const { agent, commands } = agentWith(good);
  await Promise.all([agent.ask(task), agent.ask(task)]);
  const folders = commands.map((command) => command.writable[1] ?? '');
  assert.equal(new Set(folders).size, 2);
  for (const command of commands) {
    assert.equal(command.network, 'model-door');
    assert.equal(command.cwd, '/work');
    assert.equal(command.timeoutMs, 5_000);
    assert.ok(command.args.includes(`HOME=${command.writable[1]}`));
    assert.ok(command.args.includes('/venv/python'));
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
    assert.deepEqual(commands[0]?.writable.slice(1).filter(existsSync), []);
  });
}

test('it refuses to only read, and refuses a worker that is not one of its models', async () => {
  const { agent, commands } = agentWith(good);
  await assert.rejects(agent.ask({ ...task, mode: 'read' }), AgentFailed);
  await assert.rejects(agent.ask({ ...task, worker: 'opus' }), AgentFailed);
  assert.equal(commands.length, 0);
});
