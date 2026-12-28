// People stored in Postgres: invite logic.
import type { Pool } from 'pg';
import type { Role } from '#contracts/api/console.ts';
import type { User } from '#contracts/ports/accounts/people.ts';
import { PersonExists } from '#contracts/ports/accounts/people.ts';
import { transaction } from '#packages/database/transaction.ts';
import { toUser, USER_COLUMNS } from '#packages/database/user-row.ts';

type InviteOptions = {
  pool: Pool;
  now: () => Date;
  email: string;
  role: Role;
  by: string;
};

export async function doInvite(options: InviteOptions): Promise<User> {
  const { pool, now, email, role, by } = options;
  const lowerEmail = email.toLowerCase();
  return transaction(pool, async (client) => {
    // The same lock as a first sign-in, so the two cannot both add this person.
    await client.query(`select pg_advisory_xact_lock(hashtext($1))`, [lowerEmail]);
    const { rows: existingRows } = await client.query(
      `select id from users where lower(email) = $1`,
      [lowerEmail],
    );
    if (existingRows[0]) throw new PersonExists(email);
    const { rows } = await client.query(
      `insert into users (email, role) values ($1, $2) returning ${USER_COLUMNS}`,
      [lowerEmail, role],
    );
    const user = toUser(rows[0]);
    await client.query(
      `insert into user_changes (user_id, at, by_whom, note) values ($1, $2, $3, $4)`,
      [user.id, now().toISOString(), by, 'invite'],
    );
    return user;
  });
}
