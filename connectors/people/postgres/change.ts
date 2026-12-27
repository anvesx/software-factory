// People stored in Postgres: change logic.
import type { Pool } from 'pg';
import type { User, UserChange } from '#contracts/ports/accounts/people.ts';
import { LastAdmin, NoSuchPerson } from '#contracts/ports/accounts/people.ts';
import { transaction } from '#packages/database/transaction.ts';
import { toUser, USER_COLUMNS } from '#packages/database/user-row.ts';

export async function doChange(
  pool: Pool,
  now: () => Date,
  id: string,
  change: UserChange,
  by: string,
): Promise<User> {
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
    if (updates.length > 0) {
      // LastAdmin check: only if user was an active admin before and won't be an active admin after
      const wasActiveAdmin = user.role === 'admin' && user.active;
      const willBeActiveAdmin =
        (change.role === undefined || change.role === 'admin') &&
        (change.active === undefined || change.active === true);
      const wouldRemoveAdmin = wasActiveAdmin && !willBeActiveAdmin;
      if (wouldRemoveAdmin) {
        const { rows } = await client.query(
          `select count(*) as count from users where role = 'admin' and active = true and id != $1`,
          [id],
        );
        if (parseInt(rows[0].count, 10) === 0) throw new LastAdmin();
      }
      values.push(id);
      await client.query(
        `update users set ${updates.join(', ')} where id = $${values.length}`,
        values,
      );
      if (change.active === false)
        await client.query(`delete from sessions where user_id = $1`, [id]);
      const note = Object.entries(change)
        .map(([k, v]) => `${k} to ${v}`)
        .join(', ');
      await client.query(
        `insert into user_changes (user_id, at, by_whom, note) values ($1, $2, $3, $4)`,
        [id, now().toISOString(), by, note],
      );
    }
    const { rows: updatedRows } = await client.query(
      `select ${USER_COLUMNS} from users where id = $1`,
      [id],
    );
    return toUser(updatedRows[0]);
  });
}
