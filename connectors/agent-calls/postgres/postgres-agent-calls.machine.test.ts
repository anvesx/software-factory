/** The agent-call record against Postgres: immutable questions and one ending. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { testDatabase } from '#packages/database/test-database.ts';
import { postgresAgentCalls } from './postgres-agent-calls.ts';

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

test('open saves the exact question and close writes only once', async () => {
  const calls = postgresAgentCalls({ pool, now: database.now });
  const id = await calls.open({
    runId: 'run-1',
    stage: 'building',
    worker: 'sonnet',
    prompt: '<script>exact</script>',
  });
  await calls.close(id, { tookMs: 12, failed: null });
  await calls.close(id, { tookMs: 99, failed: 'changed' });
  const { rows } = await pool.query('select * from agent_calls where id = $1', [id]);
  assert.equal(rows[0]?.prompt, '<script>exact</script>');
  assert.equal(rows[0]?.took_ms, '12');
  assert.equal(rows[0]?.failed, null);
});
