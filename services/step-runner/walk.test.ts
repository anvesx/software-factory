import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Step } from '#contracts/handoff/step.ts';
import { AgentFailed } from '#contracts/ports/work/agent.ts';
import { RUN_STATES } from '#contracts/run-states/states.ts';
import { world } from './world.ts';

test('a run goes from received to closed through all sixteen states', async () => {
  const w = await world('received');
  for (let i = 0; i < 20; i++) await w.turn();
  const events = await w.store.events(w.run.id);
  assert.deepEqual(
    events.map((e) => e.to),
    [...RUN_STATES],
  );
  assert.ok(events.every((e) => e.actor === 'factory'));
});

const agentFails = (times: number) => {
  let calls = 0;
  const step: Step = async () => {
    if (++calls <= times) throw new AgentFailed('codex', 'timeout');
    return { kind: 'done', note: 'ok' };
  };
  return { step, calls: () => calls };
};

test('a failed agent is tried once more', async () => {
  const agent = agentFails(1);
  const w = await world('building', { building: agent.step });
  await w.turn();
  assert.deepEqual([(await w.current()).state, agent.calls()], ['verifying', 2]);
});

test('an agent that fails twice pauses the run', async () => {
  const agent = agentFails(2);
  const w = await world('building', { building: agent.step });
  await w.turn();
  assert.deepEqual([(await w.current()).state, agent.calls()], ['paused', 2]);
});

test('one crashing run does not stop another, and its note is the first line', async () => {
  const w = await world('building', {
    building: async ({ run }) => {
      if (run.id === 'run-1') throw new Error('boom\nstack');
      return { kind: 'done', note: 'ok' };
    },
  });
  await w.open({ id: 'run-2', ticketId: 'V1-901' });
  await w.turn();
  assert.equal((await w.current()).state, 'paused');
  assert.equal((await w.store.events('run-1')).at(-1)?.note, 'boom');
  assert.equal((await w.store.get('run-2'))?.state, 'verifying');
});
