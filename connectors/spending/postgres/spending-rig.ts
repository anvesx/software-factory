/** Shared test setup for spending tests. */
import { testDatabase } from '#packages/database/test-database.ts';
import { postgresSpending } from './postgres-spending.ts';

export let database: Awaited<ReturnType<typeof testDatabase>>;
let pool: Awaited<ReturnType<typeof database.open>>;
export const clock = { value: '' };

export async function setUp() {
  database = await testDatabase();
  pool = await database.open();
}

export async function resetClockAndData() {
  clock.value = '2026-03-02T10:00:00Z';
  await pool.query('delete from gemini_calls');
}

export async function tearDown() {
  await pool?.end();
  await database?.drop();
}

export const spending = (dailyLimitMicros: number, from = pool) =>
  postgresSpending({ pool: from, now: () => new Date(clock.value), dailyLimitMicros });

export const call = (micros: number) => ({ model: 'gemini-3.5-flash', micros, callId: null });
export const cost = (micros: number) => ({ micros, inputTokens: 10, outputTokens: 2 });
