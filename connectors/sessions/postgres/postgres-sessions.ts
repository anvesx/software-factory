/** Sessions stored in Postgres: start, find, end, endAll. */
import { createHash } from 'node:crypto';
import type { Pool } from 'pg';
import type { Sessions } from '#contracts/ports/accounts/sessions.ts';
import { SESSION_SECONDS } from '#contracts/ports/accounts/sessions.ts';
import { toUser, USER_COLUMNS } from '#packages/database/user-row.ts';

export function postgresSessions({
  pool,
  now,
  newSecret,
}: {
  pool: Pool;
  now: () => Date;
  newSecret: () => string;
}): Sessions {
  const hashSecret = (secret: string): string => createHash('sha256').update(secret).digest('hex');

  return {
    async start(userId) {
      const secret = newSecret();
      const expiresAt = new Date(now().getTime() + SESSION_SECONDS * 1000);

      await pool.query(
        `insert into sessions (secret_hash, user_id, expires_at) values ($1, $2, $3)`,
        [hashSecret(secret), userId, expiresAt],
      );
      await pool.query(`delete from sessions where expires_at <= $1`, [now()]);

      return secret;
    },

    async find(secret) {
      const { rows } = await pool.query(
        `select ${USER_COLUMNS}
         from users u
         join sessions s on u.id = s.user_id
         where s.secret_hash = $1 and s.expires_at > $2 and u.active = true`,
        [hashSecret(secret), now().toISOString()],
      );
      return rows[0] ? toUser(rows[0]) : null;
    },

    async end(secret) {
      await pool.query(`delete from sessions where secret_hash = $1`, [hashSecret(secret)]);
    },

    async endAll(userId) {
      await pool.query(`delete from sessions where user_id = $1`, [userId]);
    },
  };
}
