/** Read operations for folders and live threads. */
import type { Pool } from 'pg';
import type { Folder, ThreadSummary } from '#contracts/api/workspace/threads.ts';
import type { OwnerScope } from '#contracts/ports/work/folders.ts';
import type { FolderRow, ThreadRow } from './rows.ts';
import { FOLDER, folder, THREAD, thread } from './rows.ts';

export async function folders(pool: Pool, scope: OwnerScope): Promise<Folder[]> {
  const { rows } = await pool.query<FolderRow>(
    `select ${FOLDER} from folders f left join threads t on t.folder_id=f.id and t.archived_at is null where f.customer_id=$1 and f.owner_id=$2 group by f.id order by f.created_at, f.id`,
    [scope.customerId, scope.ownerId],
  );
  return rows.map(folder);
}

export async function oneFolder(pool: Pool, scope: OwnerScope, id: string): Promise<Folder | null> {
  const { rows } = await pool.query<FolderRow>(
    `select ${FOLDER} from folders f left join threads t on t.folder_id=f.id and t.archived_at is null where f.customer_id=$1 and f.owner_id=$2 and f.id=$3 group by f.id`,
    [scope.customerId, scope.ownerId, id],
  );
  return rows[0] ? folder(rows[0]) : null;
}

export async function oneThread(
  pool: Pool,
  scope: OwnerScope,
  id: string,
): Promise<ThreadSummary | null> {
  const { rows } = await pool.query<ThreadRow>(
    `select ${THREAD} from threads t where t.customer_id=$1 and t.owner_id=$2 and t.id=$3`,
    [scope.customerId, scope.ownerId, id],
  );
  return rows[0] ? thread(rows[0]) : null;
}

export async function runThread(
  pool: Pool,
  scope: OwnerScope,
  runId: string,
): Promise<ThreadSummary | null> {
  const { rows } = await pool.query<ThreadRow>(
    `select ${THREAD} from threads t where t.customer_id=$1 and t.owner_id=$2 and t.run_id=$3`,
    [scope.customerId, scope.ownerId, runId],
  );
  return rows[0] ? thread(rows[0]) : null;
}
