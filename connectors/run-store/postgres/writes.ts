/** The two ways a run changes. Each writes its event in the same transaction. */

import type { Pool } from 'pg';
import pg from 'pg';
import type { Run } from '#contracts/handoff/run.ts';
import type { RunChange } from '#contracts/ports/work/run-store.ts';
import { RunExists, StaleRun } from '#contracts/ports/work/run-store.ts';
import { transaction } from '#packages/database/transaction.ts';
import { notifyRunMove } from './notify/notify.ts';
import type { RunRow } from './rows.ts';
import { addEvent, RUN_COLUMNS, toRun } from './rows.ts';

export async function createRun(
  pool: Pool,
  run: Omit<Run, 'version' | 'updatedAt'>,
  at: Date,
): Promise<Run> {
  try {
    return await transaction(pool, async (client) => {
      const { rows } = await client.query<RunRow>(
        `insert into runs (id, customer_id, ticket_id, repo, state, resume_state, waiting_for,
           version, attempt, factory_version, updated_at, owner_id, repository_id, parent_branch)
         values ($1, $2, $3, $4, $5, $6, $7, 1, $8, $9, $10, $11, $12, $13)
         returning ${RUN_COLUMNS}`,
        newRow(run, at),
      );
      const saved = toRun(rows[0] as RunRow);
      await addEvent({ client, run: saved, from: null, actor: 'factory', note: 'Run opened' });
      return saved;
    });
  } catch (error) {
    if (isSecondLiveRun(error)) throw new RunExists(run.ticketId);
    throw error;
  }
}

/** In the order of the insert's columns, without the version, which always starts at 1. */
function newRow(run: Omit<Run, 'version' | 'updatedAt'>, at: Date) {
  const { id, customerId, ticketId, repo, state, resumeState, waitingFor } = run;
  const { attempt, factoryVersion, ownerId, repositoryId, parentBranch } = run;
  const first = [id, customerId, ticketId, repo, state, resumeState, waitingFor];
  return [...first, attempt, factoryVersion, at, ownerId, repositoryId, parentBranch];
}

const isSecondLiveRun = (error: unknown) =>
  error instanceof pg.DatabaseError && error.constraint === 'one_live_run_per_ticket';

export async function saveRun(options: {
  pool: Pool;
  run: Run;
  change: RunChange;
  actor: string;
  note: string;
  at: Date;
}): Promise<Run> {
  const { pool, run, change, actor, note, at } = options;
  return transaction(pool, async (client) => {
    const { rows } = await client.query<RunRow>(
      `update runs set state = $1, resume_state = $2, waiting_for = $3, attempt = $4,
         version = version + 1, updated_at = $5
       where id = $6 and version = $7 returning ${RUN_COLUMNS}`,
      [
        change.state,
        change.resumeState,
        change.waitingFor,
        change.attempt,
        at,
        run.id,
        run.version,
      ],
    );
    if (!rows[0]) throw new StaleRun(run.id, run.version);
    const saved = toRun(rows[0]);
    await notifyRunMove({ client, before: run, after: saved, actor });
    await addEvent({ client, run: saved, from: run.state, actor, note });
    return saved;
  });
}
