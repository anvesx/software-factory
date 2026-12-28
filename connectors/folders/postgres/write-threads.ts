/** Adds and changes threads. */
import type { Pool } from 'pg';
import type { ThreadSummary } from '#contracts/api/workspace/threads.ts';
import type { OwnerScope, ThreadDraft } from '#contracts/ports/work/folders.ts';
import { runThread } from './read.ts';
import type { ThreadRow } from './rows.ts';
import { THREAD, thread } from './rows.ts';

/** Returns the thread that is already there when the person has one for this run. */
export async function addThread(
  pool: Pool,
  scope: OwnerScope,
  value: ThreadDraft,
): Promise<ThreadSummary> {
  const { rows } = await pool.query<ThreadRow>(
    `insert into threads as t (id,customer_id,owner_id,folder_id,run_id,title,created_at) values ($1,$2,$3,$4,$5,$6,$7) on conflict (customer_id,owner_id,run_id) do nothing returning ${THREAD}`,
    [
      value.id,
      scope.customerId,
      scope.ownerId,
      value.folderId,
      value.runId,
      value.title,
      value.createdAt,
    ],
  );
  const added = rows[0]
    ? thread(rows[0])
    : value.runId && (await runThread(pool, scope, value.runId));
  if (!added) throw new Error('Postgres did not return the thread');
  return added;
}

export async function changeThread(
  pool: Pool,
  scope: OwnerScope,
  id: string,
  change: { title?: string; folderId?: string; archived?: boolean },
): Promise<ThreadSummary | null> {
  const { rows } = await pool.query<ThreadRow>(
    `update threads as t set title=coalesce($4,title),folder_id=coalesce($5,folder_id),archived_at=case when $6::boolean then coalesce(archived_at,now()) when $6=false then null else archived_at end where customer_id=$1 and owner_id=$2 and id=$3 returning ${THREAD}`,
    [
      scope.customerId,
      scope.ownerId,
      id,
      change.title ?? null,
      change.folderId ?? null,
      change.archived ?? null,
    ],
  );
  return rows[0] ? thread(rows[0]) : null;
}
