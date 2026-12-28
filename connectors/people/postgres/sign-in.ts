// Finds or creates the person who has just signed in with Google.
import type { Pool, PoolClient } from 'pg';
import type { Person } from '#contracts/ports/accounts/login.ts';
import type { User } from '#contracts/ports/accounts/people.ts';
import { PersonExists } from '#contracts/ports/accounts/people.ts';
import { transaction } from '#packages/database/transaction.ts';
import { toUser, USER_COLUMNS } from '#packages/database/user-row.ts';
import { checkEmailConflict } from './email-conflict.ts';

type Existing = { id: string; subject: string | null };
type SignInOptions = { pool: Pool; now: () => Date; person: Person };

export async function doSignIn(options: SignInOptions): Promise<User> {
  const { pool, now, person } = options;
  const email = person.email.toLowerCase();
  return transaction(pool, async (client) => {
    await client.query(`select pg_advisory_xact_lock(hashtext($1))`, [email]);
    const existing = await findExisting(client, person.subject, email);
    if (existing) return updateExisting(client, existing, person, now);
    return createNew(client, email, person, now);
  });
}

/** The Google account decides. The email only finds a person who has never signed in. */
async function findExisting(
  client: PoolClient,
  subject: string,
  email: string,
): Promise<Existing | undefined> {
  const known = await client.query<Existing>(`select id, subject from users where subject = $1`, [
    subject,
  ]);
  if (known.rows[0]) return known.rows[0];
  const invited = await client.query<Existing>(
    `select id, subject from users where lower(email) = $1 and (subject is null or subject = '')`,
    [email],
  );
  return invited.rows[0];
}

async function updateExisting(
  client: PoolClient,
  existing: Existing,
  person: Person,
  now: () => Date,
): Promise<User> {
  if (existing.subject === person.subject) {
    await checkEmailConflict(client, existing.id, person.email.toLowerCase());
  }
  const { rows } = await client.query(
    `update users set subject = $1, name = $2, email = $3, last_sign_in_at = $4 where id = $5 returning ${USER_COLUMNS}`,
    [person.subject, person.name, person.email.toLowerCase(), now().toISOString(), existing.id],
  );
  return toUser(rows[0]);
}

async function createNew(
  client: PoolClient,
  email: string,
  person: Person,
  now: () => Date,
): Promise<User> {
  const { rows: conflict } = await client.query(`select id from users where lower(email) = $1`, [
    email,
  ]);
  if (conflict[0]) throw new PersonExists(email);
  const { rows } = await client.query(
    `insert into users (email, name, subject, last_sign_in_at) values ($1, $2, $3, $4) returning ${USER_COLUMNS}`,
    [email, person.name, person.subject, now().toISOString()],
  );
  return toUser(rows[0]);
}
