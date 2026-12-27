/** Two editing tasks at once never share a port; a finished task gives its port back. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AgentTask } from '#contracts/ports/work/agent.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import { antigravityAgent } from '../antigravity-agent.ts';

const models = {
  'gemini-flash': 'flash-model',
  'gemini-pro': 'pro-model',
  'gemini-checker': 'check-model',
};
const task: AgentTask = {
  worker: 'gemini-pro',
  prompt: 'edit it',
  cwd: '/work',
  mode: 'edit',
  timeoutMs: 5_000,
};

function agentOffered(offers: number[]) {
  const ports: (number | undefined)[] = [];
  const open = Promise.withResolvers<void>();
  const sandbox: Sandbox = {
    async run(command) {
      ports.push(command.listenPort);
      await open.promise;
      return { exitCode: 0, output: '{"text":"done"}', timedOut: false };
    },
  };
  const freePort = async () => offers.shift() ?? assert.fail('asked for too many ports');
  const parts = { sandbox, doorPort: 1, models, python: 'python', freePort, now: () => 0 };
  return { agent: antigravityAgent(parts), ports, finish: open.resolve };
}

test('a port that another running task holds is passed over', async () => {
  const { agent, ports, finish } = agentOffered([5000, 5000, 5001]);
  const both = Promise.all([agent.ask(task), agent.ask(task)]);
  setTimeout(finish, 50);
  await both;
  assert.deepEqual(ports.toSorted(), [5000, 5001]);
});

test('a port is free again once its task is over', async () => {
  const { agent, ports, finish } = agentOffered([5000, 5000]);
  finish();
  await agent.ask(task);
  await agent.ask(task);
  assert.deepEqual(ports, [5000, 5000]);
});
