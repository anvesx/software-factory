/** Pulse link operations: save, get token, drop. */
import type { Pool } from 'pg';
import type { PulseLink } from '#contracts/ports/accounts/connections.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import type { Vault } from '#contracts/ports/accounts/vault.ts';

type SavePulseOptions = {
  pool: Pool;
  vault: Vault;
  userId: string;
  link: PulseLink;
  token: string;
};

export async function savePulse(options: SavePulseOptions): Promise<void> {
  const { pool, vault, userId, link, token } = options;
  const sealedToken = await vault.seal(token, `pulse-token:${userId}`);
  await pool.query(
    `insert into pulse_links (user_id, url, project_id, project_name, person_id, person_name, sealed_token)
     values ($1, $2, $3, $4, $5, $6, $7)
     on conflict (user_id) do update set
       url = $2, project_id = $3, project_name = $4, person_id = $5, person_name = $6, sealed_token = $7`,
    [
      userId,
      link.url,
      link.projectId,
      link.projectName,
      link.personId,
      link.personName,
      sealedToken,
    ],
  );
}

export async function pulseToken(pool: Pool, vault: Vault, userId: string): Promise<string> {
  const { rows } = await pool.query(`select sealed_token from pulse_links where user_id = $1`, [
    userId,
  ]);
  if (rows.length === 0 || !rows[0].sealed_token) throw new NotConnected('Pulse');
  const token = await vault.open(rows[0].sealed_token, `pulse-token:${userId}`);
  return token;
}

export async function dropPulse(pool: Pool, userId: string): Promise<void> {
  await pool.query(`delete from pulse_links where user_id = $1`, [userId]);
}
