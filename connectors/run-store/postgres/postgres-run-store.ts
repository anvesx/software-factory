/** The run store in Postgres. It applies its own tables when it opens. */
import { readFile } from 'node:fs/promises';
import pg from 'pg';
import type { RunStore } from '#contracts/ports/run-store.ts';
import { evidenceLog } from './evidence.ts';
import { EVENT_COLUMNS, type EventRow, RUN_COLUMNS, type RunRow, toEvent, toRun } from './rows.ts';
import { createRun, saveRun } from './writes.ts';

const MIGRATION = new URL('./migrations/001-runs.sql', import.meta.url);

export async function postgresRunStore(options: {
  connectionString: string;
  now: () => Date;
}): Promise<RunStore & { close(): Promise<void> }> {
  const pool = new pg.Pool({ connectionString: options.connectionString });
  // Without a listener, one dropped idle connection would stop the whole program.
  pool.on('error', (error) => console.error('Run store lost an idle connection', error));
  try {
    await pool.query(await readFile(MIGRATION, 'utf8'));
  } catch (error) {
    await pool.end();
    throw error;
  }

  const runsWhere = async (column: 'id' | 'customer_id', value: string) => {
    const { rows } = await pool.query<RunRow>(
      `select ${RUN_COLUMNS} from runs where ${column} = $1 order by id`,
      [value],
    );
    return rows.map(toRun);
  };

  return {
    create: (run) => createRun(pool, run, options.now()),
    save: (run, change, actor, note) => saveRun(pool, run, change, actor, note, options.now()),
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
    close: () => pool.end(),
  };
}
