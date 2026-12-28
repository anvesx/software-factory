import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Pool } from 'pg';
import { testDatabase } from '#packages/database/test-database.ts';
import { postgresUsage } from './postgres-usage.ts';
import { addCall, addQuestion, addRecord, addRun, CUSTOMER, DAY, NOON } from './usage-rig.ts';

const database = await testDatabase();
let pool: Pool;
before(async () => {
  pool = await database.open();
});
after(async () => {
  await pool.end();
  await database.drop();
});

test('each run gets its own cost, size, times and models', async () => {
  await fillTwoRuns();
  const [two, one] = await postgresUsage({ pool }).runs(CUSTOMER, DAY);
  assert.deepEqual(one, {
    runId: 'one',
    ticketId: 'T-one',
    repo: 'acme/shop',
    state: 'closed',
    startedAt: NOON,
    endedAt: new Date(NOON.getTime() + 60_000),
    filesExpected: 4,
    filesChanged: 0,
    attempts: 1,
    models: ['flash', 'pro'],
    micros: 700,
    estimatedMicros: 400,
    inputTokens: 30,
    outputTokens: 30,
    callsWithoutTokens: 1,
  });
  assert.equal(two?.micros, 7);
  assert.equal(two?.endedAt, null, 'it goes on');
  assert.equal(two?.filesExpected, null);
});

/** Several records and questions on one run, so a wrong join would count some of them twice. */
async function fillTwoRuns() {
  await addRun(pool, 'one');
  await addRun(pool, 'two', { state: 'building', at: new Date(NOON.getTime() + 1000) });
  await addRecord(pool, 'one', 'size', { filesExpected: 2, maxAttempts: 3 });
  await addRecord(pool, 'one', 'size', { filesExpected: 4, maxAttempts: 3 });
  await addRecord(pool, 'one', 'patch', { filesChanged: 9 });
  await addRecord(pool, 'one', 'patch', { filesChanged: 0 });
  const plan = await addQuestion(pool, 'one', 'planned');
  const build = await addQuestion(pool, 'one', 'building');
  await addCall(pool, 100, { question: plan, model: 'pro', tokens: 10 });
  await addCall(pool, 200, { question: plan, tokens: 20 });
  await addCall(pool, 400, { question: build, settled: false });
  await addCall(pool, 7, { question: await addQuestion(pool, 'two', 'planned'), tokens: 1 });
}

test('a run that asked nothing costs nothing', async () => {
  await addRun(pool, 'quiet', { customer: 'quiet-customer' });
  const [quiet] = await postgresUsage({ pool }).runs('quiet-customer', DAY);
  assert.deepEqual([quiet?.micros, quiet?.callsWithoutTokens, quiet?.models], [0, 0, []]);
});

test('the period takes its first moment and leaves out its last', async () => {
  const customer = 'edges';
  await addRun(pool, 'first', { customer, at: DAY.from });
  await addRun(pool, 'last', { customer, at: DAY.to });
  await addRun(pool, 'early', { customer, at: new Date(DAY.from.getTime() - 1) });
  const runs = await postgresUsage({ pool }).runs(customer, DAY);
  assert.deepEqual(
    runs.map((run) => run.runId),
    ['first'],
  );
});
