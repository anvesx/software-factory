import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Pool } from 'pg';
import { testDatabase } from '#packages/database/test-database.ts';
import { postgresUsage } from './postgres-usage.ts';
import { addCall, addQuestion, addRun, CUSTOMER, DAY, NOON } from './usage-rig.ts';

const database = await testDatabase();
let pool: Pool;
before(async () => {
  pool = await database.open();
});
after(async () => {
  await pool.end();
  await database.drop();
});

test('totals hold every call of the period, also one without a run', async () => {
  await addRun(pool, 'run');
  const question = await addQuestion(pool, 'run', 'planned');
  await addCall(pool, 50, { question, model: 'pro', at: DAY.from, tokens: 5 });
  await addCall(pool, 25, { question, tokens: 5 });
  await addCall(pool, 500);
  await addCall(pool, 9000, { at: DAY.to });
  const usage = postgresUsage({ pool });

  const models = await usage.byModel(DAY);
  assert.deepEqual(
    models.map(({ model, micros }) => [model, micros]),
    [
      ['flash', 525],
      ['pro', 50],
    ],
  );
  const stages = await usage.byStage(DAY);
  assert.deepEqual(
    stages.map(({ stage, micros, callsWithoutTokens }) => [stage, micros, callsWithoutTokens]),
    [
      [null, 500, 1],
      ['planned', 75, 0],
    ],
  );
});

test("a run's questions come oldest first with their exact prompts", async () => {
  await addRun(pool, 'asked');
  await addQuestion(pool, 'asked', 'building', new Date(NOON.getTime() + 5));
  const first = await addQuestion(pool, 'asked', 'planned');
  await addCall(pool, 10, { question: first, model: 'pro' });
  await addCall(pool, 20, { question: first });

  const calls = (await postgresUsage({ pool }).calls(CUSTOMER, 'asked')) ?? [];
  assert.deepEqual(
    calls.map((call) => [call.prompt, call.models, call.micros, call.callsWithoutTokens]),
    [
      ['Do the planned step', ['flash', 'pro'], 30, 2],
      ['Do the building step', [], 0, 0],
    ],
  );
  assert.deepEqual([calls[0]?.at, calls[0]?.tookMs, calls[0]?.failed], [NOON, 1500, null]);
});

test("no questions, another customer's run and an unknown run are told apart", async () => {
  await addRun(pool, 'silent');
  await addRun(pool, 'theirs', { customer: 'other' });
  await addQuestion(pool, 'theirs', 'planned');
  const usage = postgresUsage({ pool });
  assert.deepEqual(await usage.calls(CUSTOMER, 'silent'), []);
  assert.equal(await usage.calls(CUSTOMER, 'theirs'), null);
  assert.equal(await usage.calls(CUSTOMER, 'nobody'), null);
});
