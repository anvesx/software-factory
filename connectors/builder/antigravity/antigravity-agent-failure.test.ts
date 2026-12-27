/** What the editing agent asks of the sandbox, and how it reports a worker that fails. */
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import type { AgentTask } from '#contracts/ports/work/agent.ts';
import { AgentFailed } from '#contracts/ports/work/agent.ts';
import type { Sandbox, SandboxCommand, SandboxResult } from '#contracts/ports/work/sandbox.ts';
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
