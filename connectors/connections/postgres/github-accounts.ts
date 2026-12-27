/** Which GitHub account belongs to which person here. One account has one person. */
import type { Pool } from 'pg';
import { DatabaseError } from 'pg';
import type { GitHubPerson } from '#contracts/ports/accounts/connections.ts';
import { GitHubAccountTaken } from '#contracts/ports/accounts/connections.ts';

const ALREADY_THERE = '23505';

export async function saveGitHubAccount(
  pool: Pool,
  userId: string,
  { id, login }: GitHubPerson,
): Promise<void> {
  try {
    await pool.query(
      `insert into github_accounts (user_id, github_id, login) values ($1, $2, $3)
       on conflict (user_id) do update set github_id = $2, login = $3`,
      [userId, id, login],
    );
  } catch (error) {
    const taken = error instanceof DatabaseError && error.code === ALREADY_THERE;
    throw taken ? new GitHubAccountTaken(login) : error;
  }
}

export async function userOfGitHub(pool: Pool, githubId: number): Promise<string | null> {
  const { rows } = await pool.query<{ user_id: string }>(
    'select user_id from github_accounts where github_id = $1',
    [githubId],
  );
  return rows[0]?.user_id ?? null;
}
