/** Local run and plan-talk agents attach the stage and run before asking. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AgentCalls, NewAgentCall } from '#contracts/ports/work/agent-calls.ts';
import { FakeAgent } from '#packages/test-kit/fakes.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { runAgent, talkAgent } from './recording.ts';

const task = {
  worker: 'sonnet' as const,
  prompt: 'question',
  cwd: '/work',
  mode: 'read' as const,
  timeoutMs: 100,
};

function rig() {
  const opened: NewAgentCall[] = [];
  const calls: AgentCalls = {
    open: async (call) => {
      opened.push(call);
      return `call-${opened.length}`;
    },
    close: async () => undefined,
  };
  const parts = {
    agent: new FakeAgent(['one', 'two']),
    stores: { agentCalls: calls },
    now: () => new Date(),
  };
  return { parts, opened };
}

test('a run step records its RunState and call id', async () => {
  const { parts, opened } = rig();
  await runAgent(parts, sampleRun({ state: 'building' })).ask(task);
  assert.equal(opened[0]?.stage, 'building');
  assert.equal(parts.agent.tasks[0]?.callId, 'call-1');
});

test('plan talk records its special stage', async () => {
  const { parts, opened } = rig();
  await talkAgent(parts, 'run-2').ask(task);
  assert.deepEqual([opened[0]?.runId, opened[0]?.stage], ['run-2', 'plan-talk']);
});

test('a side-exit state cannot become an agent stage', () => {
  const { parts } = rig();
  assert.throws(() => runAgent(parts, sampleRun({ state: 'paused' })), /has no step agent/);
});
