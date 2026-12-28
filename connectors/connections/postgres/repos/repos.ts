/** The repos of one person: add one, change its parent branch, take one off the list. */
import type { Pool } from 'pg';
import type { GitHubLink } from '#contracts/ports/accounts/repos.ts';
import { RepoNotConnected } from '#contracts/ports/accounts/repos.ts';

/** A repo that is already connected keeps the parent branch the person chose. */
export async function saveRepo(pool: Pool, userId: string, link: GitHubLink): Promise<void> {
  await pool.query(
    `insert into github_links
       (user_id, installation_id, repository_id, owner, repo, parent_branch)
     values ($1, $2, $3, $4, $5, $6)
     on conflict (user_id, repository_id) do update set
       installation_id = $2, owner = $4, repo = $5`,
    [userId, link.installationId, link.repositoryId, link.owner, link.repo, link.parentBranch],
  );
}

type OneRepo = { userId: string; repositoryId: number };

export async function setParentBranch(
  pool: Pool,
  { userId, repositoryId }: OneRepo,
  branch: string,
): Promise<void> {
  const { rowCount } = await pool.query(
    `update github_links set parent_branch = $3 where user_id = $1 and repository_id = $2`,
    [userId, repositoryId, branch],
  );
  if (!rowCount) throw new RepoNotConnected();
}

export async function dropRepo(pool: Pool, { userId, repositoryId }: OneRepo): Promise<void> {
  const { rowCount } = await pool.query(
    `delete from github_links where user_id = $1 and repository_id = $2`,
    [userId, repositoryId],
  );
  if (!rowCount) throw new RepoNotConnected();
}
