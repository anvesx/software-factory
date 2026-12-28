/** The recording wrapper saves each question before asking and preserves the agent's outcome. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AgentCalls, CallEnding, NewAgentCall } from '#contracts/ports/work/agent-calls.ts';
import { FakeAgent } from '#packages/test-kit/fakes.ts';
import { recordedAgent } from '../recorded-agent.ts';

const task = {
  worker: 'sonnet' as const,
  prompt: 'exact prompt',
  cwd: '/work',
  mode: 'read' as const,
  timeoutMs: 1000,
};
function rig(answers = ['answer']) {
  const opened: NewAgentCall[] = [];
  const closed: Array<CallEnding & { id: string }> = [];
  const log: string[] = [];
  let tick = 0;
  const calls: AgentCalls = {
    open: async (call) => {
      opened.push(call);
      return `call-${opened.length}`;
    },
    close: async (id, ending) => void closed.push({ id, ...ending }),
  };
  const agent = new FakeAgent(answers);
  const wrapped = recordedAgent({
    agent,
    calls,
    runId: 'run-1',
    stage: 'building',
    now: () => new Date(tick++ * 10),
    log: (line) => log.push(line),
  });
  return { agent, calls, wrapped, opened, closed, log };
}
test('an answer records the exact question, call id and elapsed time', async () => {
  const made = rig();
  assert.equal((await made.wrapped.ask(task)).text, 'answer');
  assert.deepEqual(made.opened, [
    { runId: 'run-1', stage: 'building', worker: 'sonnet', prompt: 'exact prompt' },
  ]);
  assert.equal(made.agent.tasks[0]?.callId, 'call-1');
  assert.deepEqual(made.closed, [{ id: 'call-1', tookMs: 10, failed: null }]);
});
test('two questions get two records', async () => {
  const made = rig(['one', 'two']);
  await made.wrapped.ask(task);
  await made.wrapped.ask({ ...task, prompt: 'second' });
  assert.equal(made.agent.tasks[0]?.callId, 'call-1');
  assert.equal(made.agent.tasks[1]?.callId, 'call-2');
});
test('an agent failure is recorded and the same error is rethrown', async () => {
  const made = rig();
  const expected = new Error('agent failed');
  made.agent.ask = async () => {
    throw expected;
  };
  const failure = await made.wrapped.ask(task).catch((error) => error);
  assert.equal(failure, expected);
  assert.equal(made.closed[0]?.failed, expected.message);
});
test('an open failure spends nothing', async () => {
  const made = rig();
  made.calls.open = async () => {
    throw new Error('database off');
  };
  await assert.rejects(made.wrapped.ask(task), /database off/);
  assert.equal(made.agent.tasks.length, 0);
});
test('a close failure keeps a good answer and is logged', async () => {
  const made = rig();
  made.calls.close = async () => {
    throw new Error('close failed');
  };
  assert.equal((await made.wrapped.ask(task)).text, 'answer');
  assert.match(made.log[0] ?? '', /close failed/);
});
