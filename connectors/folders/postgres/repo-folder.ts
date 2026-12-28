/** Finds or makes the one folder that a person has for a repository, whoever else is making it. */
import type { Pool } from 'pg';
import type { Folder } from '#contracts/api/workspace/threads.ts';
import type { OwnerScope } from '#contracts/ports/work/folders.ts';
import { oneFolder } from './read.ts';

export type RepoFolderDraft = { id: string; name: string; createdAt: string };
type Wanted = { scope: OwnerScope; repo: string; draft: RepoFolderDraft };

export async function repoFolder(
  pool: Pool,
  scope: OwnerScope,
  repo: string,
  draft: RepoFolderDraft,
): Promise<Folder> {
  const id = await folderId(pool, { scope, repo, draft });
  const folder = await oneFolder(pool, scope, id);
  if (!folder) throw new Error('Postgres did not return the repo folder');
  return folder;
}

/** Looks again after every lost race. Each extra round means one more name is taken, so it ends. */
async function folderId(pool: Pool, wanted: Wanted): Promise<string> {
  for (let round = 1; ; round++) {
    const name = round === 1 ? wanted.draft.name : `${wanted.draft.name} ${round}`;
    const id =
      (await held(pool, wanted)) ??
      (await adopted(pool, wanted)) ??
      (await inserted(pool, wanted, name));
    if (id) return id;
  }
}

async function held(pool: Pool, { scope, repo }: Wanted): Promise<string | undefined> {
  const { rows } = await pool.query<{ id: string }>(
    'select id from folders where customer_id=$1 and owner_id=$2 and repo=$3',
    [scope.customerId, scope.ownerId, repo],
  );
  return rows[0]?.id;
}

/** A folder made by hand with the repository's name becomes that repository's folder. */
async function adopted(pool: Pool, { scope, repo, draft }: Wanted): Promise<string | undefined> {
  const { rows } = await pool.query<{ id: string }>(
    `update folders set repo=$3 where customer_id=$1 and owner_id=$2 and repo is null
       and lower(name)=lower($4) returning id`,
    [scope.customerId, scope.ownerId, repo, draft.name],
  );
  return rows[0]?.id;
}

/** Undefined when the repository or the name was taken first. */
async function inserted(
  pool: Pool,
  { scope, repo, draft }: Wanted,
  name: string,
): Promise<string | undefined> {
  const { rows } = await pool.query<{ id: string }>(
    `insert into folders (id,customer_id,owner_id,name,repo,created_at)
     values ($1,$2,$3,$4,$5,$6) on conflict do nothing returning id`,
    [draft.id, scope.customerId, scope.ownerId, name, repo, draft.createdAt],
  );
  return rows[0]?.id;
}
