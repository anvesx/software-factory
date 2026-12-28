/** A sandbox that runs nothing: it records the command and gives back a set result. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import type { AgentTask } from '#contracts/ports/work/agent.ts';
import type { Sandbox, SandboxCommand, SandboxResult } from '#contracts/ports/work/sandbox.ts';
import { adkAgent } from './adk-agent.ts';

const models = {
  'gemini-flash': 'flash-model',
  'gemini-pro': 'pro-model',
  'gemini-checker': 'check-model',
};
export const task: AgentTask = {
  worker: 'gemini-flash',
  prompt: 'read it',
  cwd: '/work',
  mode: 'read',
  timeoutMs: 5_000,
};
export const good: SandboxResult = {
  exitCode: 0,
  output: 'a warning\n{"text":"hi"}\n',
  timedOut: false,
};

export function agentWith(result: SandboxResult) {
  const commands: SandboxCommand[] = [];
  const jobs: Array<{ baseUrl: string }> = [];
  const sandbox: Sandbox = {
    async run(command) {
      commands.push(command);
      for (const folder of command.writable) assert.ok(readdirSync(folder).length > 0);
      const jobFile = command.args.at(-1) ?? '';
      jobs.push(JSON.parse(readFileSync(jobFile, 'utf8')));
      return result;
    },
  };
  return { agent: adkAgent({ sandbox, doorPort: 1, models, now: () => 0 }), commands, jobs };
}
