/** One database and one pool for a whole test file, both gone when its last test ends. */
import { after } from 'node:test';
import type { Pool } from 'pg';
import { testDatabase } from './test-database.ts';

export async function testPool() {
  const database = await testDatabase();
  const pool = await database.open();
  after(async () => {
    await pool.end();
    await database.drop();
  });
  return { database, pool };
}

/** The run that a question to an agent belongs to. */
export async function addRunOne(pool: Pool, at: Date): Promise<void> {
  await pool.query(
    `insert into runs
     (id, customer_id, ticket_id, repo, parent_branch, state, version, attempt, factory_version, updated_at)
     values ('run-1', 'devx', 'V1-900', 'demo', 'main', 'building', 1, 1, 'abc', $1)`,
    [at],
  );
}
