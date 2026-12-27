/** Stands in for the sandbox, so tests say only what a worker printed or did. */
import { execFile } from 'node:child_process';
import type { AgentTask } from '#contracts/ports/work/agent.ts';
import type { SandboxResult } from '#contracts/ports/work/sandbox.ts';
import { FakeSandbox } from '#packages/test-kit/fakes.ts';
import { agentCli } from './agent-cli.ts';

export const stateDirs = {
  opus: ['/kiro'],
  sonnet: ['/kiro'],
  glm: ['/kiro'],
  qwen: ['/kiro'],
  codex: ['/cx'],
  gemini: ['/agy'],
};
export const task: AgentTask = {
  worker: 'sonnet',
  prompt: 'hi',
  cwd: '/tmp',
  mode: 'read',
  timeoutMs: 5000,
};

export const printing = (output: string) =>
  new FakeSandbox(() => ({ exitCode: 0, output, timedOut: false }));

/** Runs a real node script in place of the worker, with the worker's own arguments. */
export const running = (script: string) =>
  new FakeSandbox(
    ({ args, timeoutMs }) =>
      new Promise<SandboxResult>((resolve) => {
        const all = ['-e', script, '--', ...args];
        execFile(process.execPath, all, { timeout: timeoutMs }, (error, stdout, stderr) => {
          const exitCode = error ? Number(error.code) || 1 : 0;
          resolve({ exitCode, output: `${stdout}${stderr}`, timedOut: error?.killed === true });
        });
      }),
  );

export const ask = (sandbox: FakeSandbox, change: Partial<AgentTask> = {}) =>
  agentCli({ sandbox, stateDirs, now: () => 0 }).ask({ ...task, ...change });

export const noise =
  '[sandbox] Sandbox is off; network policy is not enforced by the local sandbox.\n';
export const footer = '\n \u001b[38;5;8m▸ Credits: 0.21 • Time: 5s\u001b[0m\n';
