/** Gives run work and plan talk an agent whose questions are saved before they are asked. */
import type { Run } from '#contracts/handoff/run.ts';
import type { Agent } from '#contracts/ports/work/agent.ts';
import type { AgentCalls } from '#contracts/ports/work/agent-calls.ts';
import { isRunState } from '#contracts/run-states/states.ts';
import { recordedAgent } from '#packages/agent-kit/recorded-agent.ts';

type RecordingParts = { agent: Agent; stores: { agentCalls: AgentCalls }; now: () => Date };

export function runAgent(parts: RecordingParts, run: Run): Agent {
  if (!isRunState(run.state)) throw new Error(`${run.state} has no step agent`);
  return wrap(parts, run.id, run.state);
}

function wrap(
  parts: RecordingParts,
  runId: string,
  stage: Parameters<typeof recordedAgent>[0]['stage'],
) {
  return recordedAgent({
    agent: parts.agent,
    calls: parts.stores.agentCalls,
    runId,
    stage,
    now: parts.now,
    log: (line) => console.error(line),
  });
}

export function talkAgent(parts: RecordingParts, runId: string): Agent {
  return wrap(parts, runId, 'plan-talk');
}
