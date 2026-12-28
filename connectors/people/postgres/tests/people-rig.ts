/** Shared setup for the people tests: a throwaway database and the people stored in it. */
import { testDatabase } from '#packages/database/test-database.ts';
import { postgresPeople } from '../postgres-people.ts';

let database: Awaited<ReturnType<typeof testDatabase>>;
export let pool: Awaited<ReturnType<typeof database.open>>;
export let people: ReturnType<typeof postgresPeople>;

export async function setUp(now?: () => Date) {
  database = await testDatabase();
  pool = await database.open();
  people = postgresPeople({ pool, now: now ?? database.now });
}

export async function tearDown() {
  await pool?.end();
  await database?.drop();
}
