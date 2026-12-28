// Refuses a change that would leave the factory without an active admin.
import type { PoolClient } from 'pg';
import type { UserChange } from '#contracts/ports/accounts/people.ts';
import { LastAdmin } from '#contracts/ports/accounts/people.ts';

/** Runs on the change's own connection, so the rows it locked are the rows counted here. */
export async function checkLastAdmin(
  client: PoolClient,
  id: string,
  user: { role: string; active: boolean },
  change: UserChange,
): Promise<void> {
  const wasActiveAdmin = user.role === 'admin' && user.active;
  const willBeActiveAdmin =
    (change.role === undefined || change.role === 'admin') &&
    (change.active === undefined || change.active === true);
  if (!wasActiveAdmin || willBeActiveAdmin) return;
  const { rows } = await client.query(
    `select count(*) as count from users where role = 'admin' and active = true and id != $1`,
    [id],
  );
  if (parseInt(rows[0].count, 10) === 0) throw new LastAdmin();
}
