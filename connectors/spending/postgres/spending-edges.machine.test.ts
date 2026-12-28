/** The edges of the spending record: exact limits, large sums, other time zones, two connections. */
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { testDatabase } from '#packages/database/test-database.ts';
import { postgresSpending } from './postgres-spending.ts';

let database: Awaited<ReturnType<typeof testDatabase>>;
let pool: Awaited<ReturnType<typeof database.open>>;
let clock = '';

before(async () => {
  database = await testDatabase();
  pool = await database.open();
});
beforeEach(async () => {
  clock = '2026-03-02T10:00:00Z';
  await pool.query('delete from gemini_calls');
});
after(async () => {
  await pool?.end();
  await database?.drop();
});

const spending = (dailyLimitMicros: number, from = pool) =>
  postgresSpending({ pool: from, now: () => new Date(clock), dailyLimitMicros });
const call = (micros: number) => ({ model: 'gemini-3.5-flash', micros, callId: null });
const cost = (micros: number) => ({ micros, inputTokens: 10, outputTokens: 2 });
const limitReached = { name: 'DailyLimitReached' };

test('a call may use exactly what is left, and one never settled keeps its share', async () => {
  const record = spending(1_000_000);
  await record.reserve(call(700_000));
  await record.reserve(call(300_000));
  await assert.rejects(record.reserve(call(1)), limitReached);
});

test('sums too large for a 32-bit number still add up', async () => {
  const record = spending(3_000_000_000);
  await record.settle(await record.reserve(call(2_500_000_000)), cost(2_500_000_000));
  await record.reserve(call(400_000_000));
  await assert.rejects(record.reserve(call(600_000_000)), limitReached);
});

test('the day is a UTC day when the database keeps another time zone', async () => {
  const singapore = await database.open();
  try {
    await singapore.query("set time zone 'Asia/Singapore'");
    const record = spending(1_000_000, singapore);
    clock = '2026-03-02T15:59:00Z';
    await record.reserve(call(500_000));
    // Midnight in Singapore has passed, but the UTC day has not ended.
    clock = '2026-03-02T16:01:00Z';
    await assert.rejects(record.reserve(call(600_000)), limitReached);
    clock = '2026-03-03T00:00:00Z';
    await record.reserve(call(1_000_000));
  } finally {
    await singapore.end();
  }
});

test('two factories on one database share the limit', async () => {
  const other = await database.open();
  try {
    await spending(1_000_000).reserve(call(800_000));
    await assert.rejects(spending(1_000_000, other).reserve(call(300_000)), limitReached);
    await spending(1_000_000, other).reserve(call(200_000));
  } finally {
    await other.end();
  }
});
