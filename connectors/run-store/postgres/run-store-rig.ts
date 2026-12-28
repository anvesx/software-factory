/** Shared test setup for run-store tests. */
import { testDatabase } from '#packages/database/test-database.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { postgresRunStore } from './postgres-run-store.ts';

export let database: Awaited<ReturnType<typeof testDatabase>>;
let pool: Awaited<ReturnType<typeof database.open>>;
export let store: ReturnType<typeof postgresRunStore>;

export async function setUp() {
  database = await testDatabase();
  pool = await database.open();
  store = postgresRunStore({ pool, now: database.now });
}

export async function tearDown() {
  await pool?.end();
  await database?.drop();
}

export const newRun = (id: string, ticketId = id, customerId = 'devx') => {
  const { version: _, updatedAt: __, ...run } = sampleRun({ id, ticketId, customerId });
  return run;
};

export const planned = {
  state: 'planned',
  resumeState: null,
  waitingFor: null,
  attempt: 1,
} as const;
