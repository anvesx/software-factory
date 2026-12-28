/** The run store in Postgres. The tables come from `packages/database`. */
import type { Pool } from 'pg';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import { evidenceLog } from './evidence.ts';
import type { EventRow, RunRow } from './rows.ts';
import { EVENT_COLUMNS, RUN_COLUMNS, toEvent, toRun } from './rows.ts';
import { createRun, saveRun } from './writes.ts';

export function postgresRunStore({ pool, now }: { pool: Pool; now: () => Date }): RunStore {
  const runsWhere = async (column: 'id' | 'customer_id', value: string) => {
    const { rows } = await pool.query<RunRow>(
      `select ${RUN_COLUMNS} from runs where ${column} = $1 order by id`,
      [value],
    );
    return rows.map(toRun);
  };

  return {
    create: (run) => createRun(pool, run, now()),
    save: (run, change, actor, note) => saveRun({ pool, run, change, actor, note, at: now() }),
    get: async (runId) => (await runsWhere('id', runId))[0] ?? null,
    list: (customerId) => runsWhere('customer_id', customerId),
    async events(runId) {
      const { rows } = await pool.query<EventRow>(
        `select ${EVENT_COLUMNS} from run_events where run_id = $1 order by version`,
        [runId],
      );
      return rows.map(toEvent);
    },
    evidence: (run) => evidenceLog(pool, run),
  };
}
