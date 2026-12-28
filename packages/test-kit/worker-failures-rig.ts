/** The ways a model worker can fail, tested the same for every agent that runs one in a sandbox. */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import type { Agent, AgentTask } from '#contracts/ports/work/agent.ts';
import { AgentFailed } from '#contracts/ports/work/agent.ts';
import type { SandboxCommand, SandboxResult } from '#contracts/ports/work/sandbox.ts';

type Subject = {
  good: SandboxResult;
  task: AgentTask;
  agentWith: (result: SandboxResult) => { agent: Agent; commands: SandboxCommand[] };
  /** Where the folders the agent must delete start in a command's writable folders. */
  ownFoldersFrom: number;
};

export function testWorkerFailures({ good, task, agentWith, ownFoldersFrom }: Subject) {
  for (const [what, result, reason] of failures(good)) {
    test(`a worker that ${what} fails with the reason, and its folder is deleted`, async () => {
      const { agent, commands } = agentWith(result);
      await assert.rejects(agent.ask(task), (error) => {
        return error instanceof AgentFailed && reason.test(error.message);
      });
      assert.deepEqual(commands[0]?.writable.slice(ownFoldersFrom).filter(existsSync), []);
    });
  }
}

const failures = (good: SandboxResult): [string, SandboxResult, RegExp][] => [
  ['times out', { ...good, timedOut: true, exitCode: null }, /timed out/],
  ['exits 1', { exitCode: 1, output: 'boom', timedOut: false }, /exit 1.*boom/],
  ['prints nonsense', { ...good, output: 'not json' }, /not json/],
  ['prints nothing', { ...good, output: '' }, /no answer/],
  ['answers with nothing', { ...good, output: '{"text":""}' }, /no answer/],
  ['names its own error', { ...good, exitCode: 1, output: '{"error":"model said no"}' }, /said no/],
];
