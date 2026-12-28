/** The agent-call record against Postgres: immutable questions and one ending. */
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { addRunOne, testPool } from '#packages/database/test-pool.ts';
import { postgresAgentCalls } from './postgres-agent-calls.ts';

const { database, pool } = await testPool();
before(() => addRunOne(pool, database.now()));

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
