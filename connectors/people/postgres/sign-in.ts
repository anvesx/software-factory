// People stored in Postgres: signIn logic.
import type { Pool } from 'pg';
import type { Person } from '#contracts/ports/accounts/login.ts';
import type { User } from '#contracts/ports/accounts/people.ts';
import { PersonExists } from '#contracts/ports/accounts/people.ts';
import { transaction } from '#packages/database/transaction.ts';
import { toUser, USER_COLUMNS } from '#packages/database/user-row.ts';

export async function doSignIn(pool: Pool, now: () => Date, person: Person): Promise<User> {
  const email = person.email.toLowerCase();
  return transaction(pool, async (client) => {
    await client.query(`select pg_advisory_xact_lock(hashtext($1))`, [email]);
    let { rows } = await client.query(`select ${USER_COLUMNS} from users where subject = $1`, [
      person.subject,
    ]);
    if (rows[0]) {
      // Check if the new email is already used by another user
      const { rows: existingRows } = await client.query(
        `select id from users where lower(email) = $1 and id != $2`,
        [email, rows[0].id],
      );
      if (existingRows[0]) throw new PersonExists(email);
      await client.query(
        `update users set name = $1, email = $2, last_sign_in_at = $3 where id = $4`,
        [person.name, email, now().toISOString(), rows[0].id],
      );
      ({ rows } = await client.query(`select ${USER_COLUMNS} from users where id = $1`, [
        rows[0].id,
      ]));
      return toUser(rows[0]);
    }
    ({ rows } = await client.query(
      `select ${USER_COLUMNS} from users where lower(email) = $1 and (subject is null or subject = '')`,
      [email],
    ));
    if (rows[0]) {
      await client.query(
        `update users set subject = $1, name = $2, email = $3, last_sign_in_at = $4 where id = $5`,
        [person.subject, person.name, email, now().toISOString(), rows[0].id],
      );
      ({ rows } = await client.query(`select ${USER_COLUMNS} from users where id = $1`, [
        rows[0].id,
      ]));
      return toUser(rows[0]);
    }
    ({ rows } = await client.query(`select id from users where lower(email) = $1`, [email]));
    if (rows[0]) throw new PersonExists(email);
    ({ rows } = await client.query(
      `insert into users (email, name, subject, last_sign_in_at) values ($1, $2, $3, $4) returning ${USER_COLUMNS}`,
      [email, person.name, person.subject, now().toISOString()],
    ));
    return toUser(rows[0]);
  });
}
