/** Every question one run asked its agents, with the exact prompt and what the answer cost. */
import type { Pool } from 'pg';
import type { AgentCallUsage } from '#contracts/ports/accounts/usage.ts';
import type { CostRow } from './costs.ts';
import { COST_COLUMNS, toCost } from './costs.ts';

export async function callsOf(
  pool: Pool,
  customerId: string,
  runId: string,
): Promise<AgentCallUsage[] | null> {
  const { rows } = await pool.query<CallRow | NoCalls>(CALLS, [customerId, runId]);
  if (rows.length === 0) return null;
  return rows.filter(hasCall).map((row) => ({
    ...row,
    ...toCost(row),
    models: row.models ?? [],
    tookMs: row.tookMs === null ? null : Number(row.tookMs),
  }));
}

/** The run comes first, so a run that asked nothing gives one empty row and an unknown run none. */
type NoCalls = { id: null };
type CallRow = Omit<AgentCallUsage, keyof CostRow | 'models' | 'tookMs'> &
  CostRow & { models: string[] | null; tookMs: string | null };

function hasCall(row: CallRow | NoCalls): row is CallRow {
  return row.id !== null;
}

const CALLS = `
select agent_calls.id, stage, worker, prompt, agent_calls.at, took_ms as "tookMs", failed,
  array_agg(distinct model order by model) filter (where model is not null) as models,
  ${COST_COLUMNS}
from runs
  left join agent_calls on agent_calls.run_id = runs.id
  left join gemini_calls on agent_call_id = agent_calls.id
where runs.customer_id = $1 and runs.id = $2
group by agent_calls.id order by agent_calls.at, agent_calls.id`;
