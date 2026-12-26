/** Evidence, and the rule that history is never rewritten, against a real Postgres. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import pg from 'pg';
import { testDatabase } from '#packages/database/test-database.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { postgresRunStore } from './postgres-run-store.ts';

let database: Awaited<ReturnType<typeof testDatabase>>;
let pool: Awaited<ReturnType<typeof database.open>>;
let store: ReturnType<typeof postgresRunStore>;
before(async () => {
  database = await testDatabase();
  pool = await database.open();
  store = postgresRunStore({ pool, now: database.now });
});
after(async () => {
  await pool?.end();
  await database?.drop();
});

const newRun = (id: string) => {
  const { version: _, updatedAt: __, ...run } = sampleRun({ id, ticketId: id });
  return run;
};

test('evidence comes back in order and latest is the newest of its kind', async () => {
  const log = store.evidence(await store.create(newRun('a')));
  const other = store.evidence(await store.create(newRun('b')));
  assert.equal(await log.latest('answer'), null);
  await log.add('answer', { author: 'asha', text: 'first' });
  await log.add('checks', [{ name: 'lint', passed: true, detail: '' }]);
  await log.add('answer', { author: 'asha', text: 'second' });
  await other.add('answer', { author: 'ben', text: 'another run' });
  assert.deepEqual(
    (await log.all('answer')).map((answer) => answer.text),
    ['first', 'second'],
  );
  assert.equal((await log.latest('answer'))?.text, 'second');
  assert.deepEqual(await log.all('checks'), [[{ name: 'lint', passed: true, detail: '' }]]);
  assert.equal(await log.latest('plan'), null);
});

test('the database refuses to change or delete events and evidence', async () => {
  const run = await store.create(newRun('c'));
  await store.evidence(run).add('merge', { commit: 'abc' });
  const client = new pg.Client({ connectionString: database.connectionString });
  await client.connect();
  try {
    for (const table of ['run_events', 'evidence']) {
      for (const sql of [`update ${table} set customer_id = 'x'`, `delete from ${table}`]) {
        await assert.rejects(client.query(sql), /never changed/, sql);
      }
    }
  } finally {
    await client.end();
  }
});
