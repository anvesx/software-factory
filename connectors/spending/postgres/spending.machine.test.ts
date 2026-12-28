/** The spending record against a real Postgres: the limit, the day, and calls at the same moment. */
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
test('a call that would pass the limit is refused with a sentence, and is not recorded', async () => {
  const record = spending(1_000_000);
  await record.reserve(call(800_000));
  await assert.rejects(record.reserve(call(600_000)), {
    name: 'DailyLimitReached',
    message: /limit of \$1\.00 for today.*\$0\.80 is used.*could cost \$0\.60/,
  });
  await record.reserve(call(200_000));
  await assert.rejects(record.reserve(call(1)), { name: 'DailyLimitReached' });
});

test('the real cost replaces the amount set aside, once', async () => {
  const record = spending(1_000_000);
  const id = await record.reserve(call(900_000));
  await record.settle(id, cost(100_000));
  await record.settle(id, cost(0));
  await record.reserve(call(900_000));
  await assert.rejects(record.reserve(call(1)), /\$1\.00 is used/);
});

test('twenty calls at once cannot pass the limit together', async () => {
  const record = spending(500_000);
  const tries = Array.from({ length: 20 }, () => record.reserve(call(100_000)));
  const results = await Promise.allSettled(tries);
  assert.equal(results.filter((one) => one.status === 'fulfilled').length, 5);
});

for (const [today, tomorrow] of [
  ['2026-03-02', '2026-03-03'],
  ['2026-12-31', '2027-01-01'],
]) {
  test(`${today} ends at midnight UTC, and a late settle counts for that day`, async () => {
    const record = spending(1_000_000);
    clock = `${today}T23:59:59.999Z`;
    const id = await record.reserve(call(1_000_000));
    await assert.rejects(record.reserve(call(1)), { name: 'DailyLimitReached' });
    clock = `${tomorrow}T00:00:00.000Z`;
    await record.settle(id, cost(700_000));
    await record.reserve(call(1_000_000));
    await assert.rejects(record.reserve(call(1)), { name: 'DailyLimitReached' });
  });
}

test('a limit of zero refuses every call', async () => {
  await assert.rejects(spending(0).reserve(call(1)), /limit of \$0\.00/);
});

test('the record is still there after a restart', async () => {
  await spending(1_000_000).reserve(call(1_000_000));
  const again = await database.open();
  const refused = spending(1_000_000, again).reserve(call(1));
  await assert.rejects(refused, /is used/).finally(() => again.end());
});
