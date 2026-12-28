/** The period's Gemini calls summed by model and by step, also those that belong to no run. */
import type { Pool } from 'pg';
import type { Period, Usage } from '#contracts/ports/accounts/usage.ts';
import type { Stage } from '#contracts/ports/work/agent-calls.ts';
import type { CostRow } from './costs.ts';
import { COST_COLUMNS, toCost } from './costs.ts';

export async function costByModel(pool: Pool, { from, to }: Period): ReturnType<Usage['byModel']> {
  const { rows } = await pool.query<CostRow & { model: string }>(
    `select model, ${COST_COLUMNS}
     from gemini_calls where at >= $1 and at < $2
     group by model order by sum(micros) desc, model`,
    [from, to],
  );
  return rows.map((row) => ({ model: row.model, ...toCost(row) }));
}

export async function costByStage(pool: Pool, { from, to }: Period): ReturnType<Usage['byStage']> {
  const { rows } = await pool.query<CostRow & { stage: Stage | null }>(
    `select stage, ${COST_COLUMNS}
     from gemini_calls left join agent_calls on agent_calls.id = agent_call_id
     where gemini_calls.at >= $1 and gemini_calls.at < $2
     group by stage order by sum(micros) desc, stage`,
    [from, to],
  );
  return rows.map((row) => ({ stage: row.stage, ...toCost(row) }));
}
