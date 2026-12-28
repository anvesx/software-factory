/** Gemini spending links to a saved agent call and refuses an unknown foreign key. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { testDatabase } from '#packages/database/test-database.ts';
import { postgresSpending } from './postgres-spending.ts';

let database: Awaited<ReturnType<typeof testDatabase>>;
let pool: Awaited<ReturnType<typeof database.open>>;
before(async () => {
  database = await testDatabase();
  pool = await database.open();
  await pool.query(
    `insert into runs
     (id, customer_id, ticket_id, repo, state, version, attempt, factory_version, updated_at)
     values ('run-1', 'devx', 'V1-900', 'demo', 'building', 1, 1, 'abc', $1)`,
    [database.now()],
  );
});
after(async () => {
  await pool?.end();
  await database?.drop();
});

test('the saved call receives money and tokens', async () => {
  const callId = randomUUID();
  await pool.query(
    `insert into agent_calls (id, run_id, stage, worker, prompt, at)
     values ($1, 'run-1', 'building', 'sonnet', 'p', $2)`,
    [callId, database.now()],
  );
  const spending = postgresSpending({ pool, now: database.now, dailyLimitMicros: 1000 });
  const id = await spending.reserve({ model: 'gemini-3.5-flash', micros: 900, callId });
  await spending.settle(id, { micros: 240, inputTokens: 100, outputTokens: 10 });
  const { rows } = await pool.query('select * from gemini_calls where id = $1', [id]);
  assert.equal(rows[0]?.agent_call_id, callId);
  assert.equal(rows[0]?.input_tokens, '100');
  assert.equal(rows[0]?.output_tokens, '10');
});

test('an unknown agent call breaks the foreign key', async () => {
  const spending = postgresSpending({ pool, now: database.now, dailyLimitMicros: 1000 });
  const call = { model: 'gemini-3.5-flash', micros: 1, callId: randomUUID() };
  await assert.rejects(spending.reserve(call), { code: '23503' });
});
