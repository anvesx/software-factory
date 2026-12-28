/** Shared setup for the editing agent's tests: a task, and an agent on a sandbox that runs nothing. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import type { AgentTask } from '#contracts/ports/work/agent.ts';
import type { Sandbox, SandboxCommand, SandboxResult } from '#contracts/ports/work/sandbox.ts';
import { antigravityAgent } from './antigravity-agent.ts';

const models = {
  'gemini-flash': 'flash-model',
  'gemini-pro': 'pro-model',
  'gemini-checker': 'check-model',
};
export const task: AgentTask = {
  worker: 'gemini-flash',
  prompt: 'read it',
  cwd: '/work',
  mode: 'edit',
  timeoutMs: 5_000,
};
export const good: SandboxResult = {
  exitCode: 0,
  output: 'a warning\n{"text":"hi"}\n',
  timedOut: false,
};

let nextPort = 5000;
const freePort = async () => nextPort++;
const settings = { doorPort: 1, models, python: '/venv/python', freePort, now: () => 0 };

export function agentWith(result: SandboxResult) {
  const commands: SandboxCommand[] = [];
  const jobs: Array<{ baseUrl: string }> = [];
  const sandbox: Sandbox = {
    async run(command) {
      commands.push(command);
      assert.equal(command.writable[0], '/work');
      assert.ok(readdirSync(command.writable[1] ?? '').length > 0);
      jobs.push(JSON.parse(readFileSync(`${command.writable[1]}/job.json`, 'utf8')));
      return result;
    },
  };
  return { agent: antigravityAgent({ ...settings, sandbox }), commands, jobs };
}
