/** Every run that started in a period, with its size and what it cost. */
import type { Pool } from 'pg';
import type { Period, RunUsage } from '#contracts/ports/accounts/usage.ts';
import type { CostRow } from './costs.ts';
import { COST_COLUMNS, toCost } from './costs.ts';

export async function runsStarted(
  pool: Pool,
  customerId: string,
  { from, to }: Period,
): Promise<RunUsage[]> {
  const { rows } = await pool.query<RunRow>(RUNS, [customerId, from, to]);
  return rows.map((row) => ({ ...row, ...toCost(row), models: row.models ?? [] }));
}

type RunRow = Omit<RunUsage, keyof CostRow | 'models'> & CostRow & { models: string[] | null };

// Events and costs are summed apart: joined to the run together, each cost would count per event.
const RUNS = `
with times as (
  select run_id, min(at) as "startedAt",
    max(at) filter (where to_state in ('closed', 'failed', 'cancelled')) as "endedAt"
  from run_events where customer_id = $1 group by run_id
), costs as (
  select run_id, array_agg(distinct model order by model) as models, ${COST_COLUMNS}
  from agent_calls join gemini_calls on agent_call_id = agent_calls.id
  group by run_id
)
select runs.id as "runId", ticket_id as "ticketId", repo, state, attempt as attempts,
  "startedAt", "endedAt",
  ${newest('size', 'filesExpected')}, ${newest('patch', 'filesChanged')},
  models, micros, "estimatedMicros", "inputTokens", "outputTokens", "callsWithoutTokens"
from runs join times on times.run_id = runs.id left join costs on costs.run_id = runs.id
where runs.customer_id = $1 and "startedAt" >= $2 and "startedAt" < $3
order by "startedAt" desc, runs.id`;

/** One number out of the run's newest record of a kind. A run saves a new record on every try. */
function newest(kind: 'size' | 'patch', field: 'filesExpected' | 'filesChanged'): string {
  return `(select (body->>'${field}')::int from evidence
    where run_id = runs.id and kind = '${kind}' order by number desc limit 1) as "${field}"`;
}
