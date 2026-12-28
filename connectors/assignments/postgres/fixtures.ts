/** A real Postgres with people and runs in it, for the tests in this folder. */
import type { TestContext } from 'node:test';
import type { AssignedCard } from '#contracts/ports/work/assignments.ts';
import { testDatabase } from '#packages/database/test-database.ts';
import { postgresAssignments } from './postgres-assignments.ts';

export const card = (ticketId: string, title = `Title of ${ticketId}`): AssignedCard => ({
  ticketId,
  title,
});

export async function database(t: TestContext) {
  const { open, now, drop } = await testDatabase();
  const pool = await open();
  t.after(async () => {
    await pool.end();
    await drop();
  });

  async function person(email: string): Promise<string> {
    const { rows } = await pool.query<{ id: string }>(
      `insert into users (email, role) values ($1, 'requester') returning id`,
      [email],
    );
    return String(rows[0]?.id);
  }

  async function run(id: string, ownerId: string): Promise<string> {
    await pool.query(
      `insert into runs (id, customer_id, ticket_id, repo, state, version, attempt,
         factory_version, updated_at, owner_id, parent_branch)
       values ($1, 'local', $1, 'repo', 'closed', 1, 1, 'test', now(), $2, 'main')`,
      [id, ownerId],
    );
    return id;
  }

  return { pool, person, run, assignments: postgresAssignments({ pool, now }) };
}

export const ids = (found: { ticketId: string }[]) => found.map(({ ticketId }) => ticketId).sort();
