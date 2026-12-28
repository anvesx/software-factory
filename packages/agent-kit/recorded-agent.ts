/** Wraps an agent so every question is durable before work and gets one ending. */
import type { Agent } from '#contracts/ports/work/agent.ts';
import type { AgentCalls, Stage } from '#contracts/ports/work/agent-calls.ts';

type Parts = {
  agent: Agent;
  calls: AgentCalls;
  runId: string;
  stage: Stage;
  now: () => Date;
  log(line: string): void;
};

export function recordedAgent({ agent, calls, runId, stage, now, log }: Parts): Agent {
  return {
    async ask(task) {
      const id = await calls.open({ runId, stage, worker: task.worker, prompt: task.prompt });
      const started = now().getTime();
      try {
        const answer = await agent.ask({ ...task, callId: id });
        await closeSafely({ calls, id, tookMs: elapsed(now, started), failed: null, log });
        return answer;
      } catch (error) {
        await closeSafely({ calls, id, tookMs: elapsed(now, started), failed: reason(error), log });
        throw error;
      }
    },
  };
}

type Closing = {
  calls: AgentCalls;
  id: string;
  tookMs: number;
  failed: string | null;
  log(line: string): void;
};

async function closeSafely({ calls, id, tookMs, failed, log }: Closing): Promise<void> {
  try {
    await calls.close(id, { tookMs, failed });
  } catch (error) {
    log(`Could not close agent call ${id}: ${reason(error)}`);
  }
}

function elapsed(now: () => Date, started: number): number {
  return Math.max(0, now().getTime() - started);
}

function reason(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
