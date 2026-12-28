/** Makes and renames folders. A name that is taken is refused by the database, so no race slips by. */
import type { Pool } from 'pg';
import type { Folder } from '#contracts/api/workspace/threads.ts';
import type { OwnerScope } from '#contracts/ports/work/folders.ts';
import { FolderNameTaken } from '#contracts/ports/work/folders.ts';
import type { FolderRow } from './rows.ts';
import { folder } from './rows.ts';

const ALREADY_THERE = '23505';

export async function addFolder(
  pool: Pool,
  scope: OwnerScope,
  value: Omit<Folder, 'threadCount'>,
): Promise<Folder> {
  const { rows } = await named(
    pool,
    `insert into folders (id,customer_id,owner_id,name,repo,created_at) values ($1,$2,$3,$4,$5,$6) returning id,name,repo,created_at as "createdAt",'0' as "threadCount"`,
    [value.id, scope.customerId, scope.ownerId, value.name, value.repo, value.createdAt],
  );
  if (!rows[0]) throw new Error('Postgres did not return the folder');
  return folder(rows[0]);
}

async function named(pool: Pool, sql: string, values: unknown[]) {
  try {
    return await pool.query<FolderRow>(sql, values);
  } catch (error) {
    if ((error as { code?: string }).code === ALREADY_THERE) throw new FolderNameTaken();
    throw error;
  }
}

export async function rename(
  pool: Pool,
  scope: OwnerScope,
  id: string,
  name: string,
): Promise<Folder | null> {
  const { rows } = await named(
    pool,
    `update folders set name=$4 where customer_id=$1 and owner_id=$2 and id=$3 returning id,name,repo,created_at as "createdAt",'0' as "threadCount"`,
    [scope.customerId, scope.ownerId, id, name],
  );
  return rows[0] ? folder(rows[0]) : null;
}
