/** How a model worker answers and fails, tested the same for every agent that runs one in a sandbox. */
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

type Answering = Pick<Subject, 'good' | 'task'> & {
  agentWith: (result: SandboxResult) => { agent: Agent; jobs: Array<{ baseUrl: string }> };
};

/** A question with a record of its own asks through an address that names it. */
export function testAnswerAndAddress({ good, task, agentWith }: Answering) {
  test('the last line is the answer, and a recorded question names its call', async () => {
    const { agent, jobs } = agentWith(good);
    assert.deepEqual(await agent.ask(task), { text: 'hi', worker: 'gemini-flash', tookMs: 0 });
    const callId = '3c6b0c2f-502a-4d5d-905d-57a78341ef50';
    await agent.ask({ ...task, callId });
    const door = 'http://127.0.0.1:1/gemini';
    assert.deepEqual(
      jobs.map((job) => job.baseUrl),
      [door, `${door}/calls/${callId}`],
    );
  });
}
