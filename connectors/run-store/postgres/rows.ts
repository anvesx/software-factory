/** Turns rows of `runs` and `run_events` into the shapes in the contracts, and writes events. */
import type { PoolClient } from 'pg';
import type { RunEvent } from '#contracts/events/run-event.ts';
import type { Run } from '#contracts/handoff/run.ts';

export const RUN_COLUMNS = `id, customer_id as "customerId", owner_id as "ownerId", ticket_id as "ticketId", repo,
  repository_id as "repositoryId", parent_branch as "parentBranch", state,
  resume_state as "resumeState", waiting_for as "waitingFor", version, attempt,
  factory_version as "factoryVersion", updated_at as "updatedAt"`;

export const EVENT_COLUMNS = `run_id as "runId", customer_id as "customerId", version, at,
  from_state as "from", to_state as "to", actor, note`;

/** Postgres hands a bigint over as text. */
export type RunRow = Omit<Run, 'updatedAt' | 'repositoryId'> & {
  updatedAt: Date;
  repositoryId: string | null;
};
export type EventRow = Omit<RunEvent, 'at'> & { at: Date };

export const toRun = (row: RunRow): Run => ({
  ...row,
  repositoryId: row.repositoryId === null ? null : Number(row.repositoryId),
  updatedAt: row.updatedAt.toISOString(),
});
export const toEvent = (row: EventRow): RunEvent => ({ ...row, at: row.at.toISOString() });

type EventOptions = {
  client: PoolClient;
  run: Run;
  from: Run['state'] | null;
  actor: string;
  note: string;
};

export async function addEvent(options: EventOptions): Promise<void> {
  const { client, run, from, actor, note } = options;
  await client.query(
    `insert into run_events
       (run_id, customer_id, version, at, from_state, to_state, actor, note)
     values ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [run.id, run.customerId, run.version, run.updatedAt, from, run.state, actor, note],
  );
}
