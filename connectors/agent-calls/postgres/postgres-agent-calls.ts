/** Stores each agent question before it runs and writes its ending at most once. */
import type { Pool } from 'pg';
import type { AgentCalls } from '#contracts/ports/work/agent-calls.ts';

export function postgresAgentCalls({ pool, now }: { pool: Pool; now: () => Date }): AgentCalls {
  return {
    async open(call) {
      const { rows } = await pool.query<{ id: string }>(
        `insert into agent_calls (run_id, stage, worker, prompt, at)
         values ($1, $2, $3, $4, $5) returning id`,
        [call.runId, call.stage, call.worker, call.prompt, now()],
      );
      const id = rows[0]?.id;
      if (!id) throw new Error('Postgres did not return the saved agent call id');
      return id;
    },
    async close(id, ending) {
      await pool.query(
        `update agent_calls set took_ms = $2, failed = $3
         where id = $1 and took_ms is null`,
        [id, ending.tookMs, ending.failed],
      );
    },
  };
}
