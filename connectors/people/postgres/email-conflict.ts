// Stops one email from belonging to two people.
import type { PoolClient } from 'pg';
import { PersonExists } from '#contracts/ports/accounts/people.ts';

/** A changed Google email may already belong to someone else here. */
export async function checkEmailConflict(
  client: PoolClient,
  userId: string,
  newEmail: string,
): Promise<void> {
  const { rows } = await client.query(`select id from users where lower(email) = $1 and id != $2`, [
    newEmail,
    userId,
  ]);
  if (rows[0]) throw new PersonExists(newEmail);
}
