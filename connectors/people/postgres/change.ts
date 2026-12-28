// People stored in Postgres: change logic.
import type { Pool, PoolClient } from 'pg';
import type { User, UserChange } from '#contracts/ports/accounts/people.ts';
import { NoSuchPerson } from '#contracts/ports/accounts/people.ts';
import { transaction } from '#packages/database/transaction.ts';
import { toUser, USER_COLUMNS } from '#packages/database/user-row.ts';
import { checkLastAdmin } from './admin-check.ts';

type ChangeOptions = { pool: Pool; now: () => Date; id: string; change: UserChange; by: string };

export async function doChange(options: ChangeOptions): Promise<User> {
  const { pool, now, id, change, by } = options;
  return transaction(pool, async (client) => {
    await client.query(
      `select id from users where id = $1 or (role = 'admin' and active) order by id for update`,
      [id],
    );
    const { rows: userRows } = await client.query(
      `select id, role, active from users where id = $1`,
      [id],
    );
    if (!userRows[0]) throw new NoSuchPerson();
    const user = userRows[0];
    const { updates, values } = collectUpdates(user, change);
    if (updates.length > 0)
      await applyChange({ client, id, user, change, updates, values, now, by });
    const { rows: updatedRows } = await client.query(
      `select ${USER_COLUMNS} from users where id = $1`,
      [id],
    );
    return toUser(updatedRows[0]);
  });
}

function collectUpdates(user: { role: string; active: boolean }, change: UserChange) {
  const updates: string[] = [];
  const values: (string | boolean)[] = [];
  if (change.role !== undefined && change.role !== user.role) {
    updates.push(`role = $${values.length + 1}`);
    values.push(change.role);
  }
  if (change.active !== undefined && change.active !== user.active) {
    updates.push(`active = $${values.length + 1}`);
    values.push(change.active);
  }
  return { updates, values };
}

async function applyChange(options: {
  client: PoolClient;
  id: string;
  user: { role: string; active: boolean };
  change: UserChange;
  updates: string[];
  values: (string | boolean)[];
  now: () => Date;
  by: string;
}): Promise<void> {
  const { client, id, user, change, updates, values, now, by } = options;
  await checkLastAdmin(client, id, user, change);
  values.push(id);
  await client.query(`update users set ${updates.join(', ')} where id = $${values.length}`, values);
  if (change.active === false) await client.query(`delete from sessions where user_id = $1`, [id]);
  const note = Object.entries(change)
    .map(([k, v]) => `${k} to ${v}`)
    .join(', ');
  await client.query(
    `insert into user_changes (user_id, at, by_whom, note) values ($1, $2, $3, $4)`,
    [id, now().toISOString(), by, note],
  );
}
