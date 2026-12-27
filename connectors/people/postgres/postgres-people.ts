// People stored in Postgres: list, get, signIn, invite, change, history.
import type { Pool } from 'pg';
import type { People, PersonEvent } from '#contracts/ports/accounts/people.ts';
import { toUser, USER_COLUMNS } from '#packages/database/user-row.ts';
import { doChange } from './change.ts';
import { doInvite } from './invite.ts';
import { doSignIn } from './sign-in.ts';

export function postgresPeople({ pool, now }: { pool: Pool; now: () => Date }): People {
  return {
    async list() {
      const { rows } = await pool.query(`select ${USER_COLUMNS} from users order by created_at`);
      return rows.map(toUser);
    },
    async get(id) {
      const { rows } = await pool.query(`select ${USER_COLUMNS} from users where id = $1`, [id]);
      return rows[0] ? toUser(rows[0]) : null;
    },
    async signIn(person) {
      return doSignIn(pool, now, person);
    },
    async invite(email, role, by) {
      return doInvite(pool, now, email, role, by);
    },
    async change(id, change, by) {
      return doChange(pool, now, id, change, by);
    },
    async history(id) {
      const { rows } = await pool.query(
        `select at, by_whom as by, note from user_changes where user_id = $1 order by number`,
        [id],
      );
      return rows.map(
        (row): PersonEvent => ({
          at: row.at instanceof Date ? row.at.toISOString() : row.at,
          by: row.by,
          note: row.note,
        }),
      );
    },
  };
}
