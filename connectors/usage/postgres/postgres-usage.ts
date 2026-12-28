/** Reads what the factory solved and what it cost, from Postgres. */
import type { Pool } from 'pg';
import type { Usage } from '#contracts/ports/accounts/usage.ts';
import { callsOf } from './calls.ts';
import { runsStarted } from './runs.ts';
import { costByModel, costByStage } from './totals.ts';

export function postgresUsage({ pool }: { pool: Pool }): Usage {
  return {
    runs: (customerId, period) => runsStarted(pool, customerId, period),
    byModel: (period) => costByModel(pool, period),
    byStage: (period) => costByStage(pool, period),
    calls: (customerId, runId) => callsOf(pool, customerId, runId),
  };
}
