/** A person's GitHub sign-in: keep it sealed, read it while it is valid, forget all of GitHub. */
import type { Pool } from 'pg';
import type { GitHubGrant } from '#contracts/ports/accounts/connections.ts';
import type { Vault } from '#contracts/ports/accounts/vault.ts';

export async function dropGitHub(pool: Pool, userId: string): Promise<void> {
  await pool.query(`delete from github_grants where user_id = $1`, [userId]);
  await pool.query(`delete from github_links where user_id = $1`, [userId]);
  await pool.query(`delete from github_accounts where user_id = $1`, [userId]);
}

export async function saveGrant(
  pool: Pool,
  vault: Vault,
  userId: string,
  grant: GitHubGrant,
): Promise<void> {
  const sealedToken = await vault.seal(grant.token, `github-grant:${userId}`);
  await pool.query(
    `insert into github_grants (user_id, sealed_token, expires_at)
     values ($1, $2, $3)
     on conflict (user_id) do update set sealed_token = $2, expires_at = $3`,
    [userId, sealedToken, grant.expiresAt],
  );
}

export async function grant(
  pool: Pool,
  vault: Vault,
  userId: string,
  now: () => Date,
): Promise<{ token: string; expiresAt: string } | null> {
  const { rows } = await pool.query(
    `select sealed_token, expires_at from github_grants where user_id = $1`,
    [userId],
  );
  if (rows.length === 0 || !rows[0].sealed_token) return null;
  if (rows[0].expires_at <= now()) return null;
  const token = await vault.open(rows[0].sealed_token, `github-grant:${userId}`);
  return { token, expiresAt: rows[0].expires_at.toISOString() };
}

export async function dropGrant(pool: Pool, userId: string): Promise<void> {
  await pool.query(`delete from github_grants where user_id = $1`, [userId]);
}
