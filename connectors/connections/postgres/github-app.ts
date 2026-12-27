/** GitHub app operations: get, save. */
import type { Pool } from 'pg';
import type { GitHubApp } from '#contracts/ports/accounts/connections.ts';
import type { Vault } from '#contracts/ports/accounts/vault.ts';

export async function getGitHubApp(pool: Pool, vault: Vault): Promise<GitHubApp | null> {
  const { rows } = await pool.query(`select * from github_app where only_one = true`);
  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    id: Number(row.id),
    slug: row.slug,
    clientId: row.client_id,
    clientSecret: await vault.open(row.sealed_client_secret, 'github-app:clientSecret'),
    privateKey: await vault.open(row.sealed_private_key, 'github-app:privateKey'),
  };
}

export async function saveGitHubApp(pool: Pool, vault: Vault, app: GitHubApp): Promise<void> {
  const sealedClientSecret = await vault.seal(app.clientSecret, 'github-app:clientSecret');
  const sealedPrivateKey = await vault.seal(app.privateKey, 'github-app:privateKey');
  await pool.query(
    `insert into github_app (only_one, id, slug, client_id, sealed_client_secret, sealed_private_key)
     values (true, $1, $2, $3, $4, $5)
     on conflict (only_one) do update set
       id = $1, slug = $2, client_id = $3, sealed_client_secret = $4, sealed_private_key = $5`,
    [app.id, app.slug, app.clientId, sealedClientSecret, sealedPrivateKey],
  );
}
