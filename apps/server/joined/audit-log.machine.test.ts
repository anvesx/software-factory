/** The audit log against a real Postgres: three sources in one newest-first list, windowed. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { postgresAudit } from '#connectors/audit/postgres/postgres-audit.ts';
import { postgresFactorySwitch } from '#connectors/factory/postgres/postgres-factory-switch.ts';
import { postgresPeople } from '#connectors/people/postgres/postgres-people.ts';
import { postgresRunStore } from '#connectors/run-store/postgres/postgres-run-store.ts';
import { testDatabase } from '#packages/database/test-database.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';

let database: Awaited<ReturnType<typeof testDatabase>>;
let pool: Awaited<ReturnType<typeof database.open>>;
let audit: ReturnType<typeof postgresAudit>;
const all = { limit: 50, offset: 0 };

before(async () => {
  database = await testDatabase();
  pool = await database.open();
  audit = postgresAudit({ pool });
  await writeHistory();
});
after(async () => {
  await pool?.end();
  await database?.drop();
});

async function writeHistory() {
  const now = database.now;
  const store = postgresRunStore({ pool, now });
  const run = await store.create(fresh('r1', 'devx'));
  await store.create(fresh('r2', 'other'));
  const planned = { state: 'planned', resumeState: null, waitingFor: null, attempt: 1 } as const;
  await store.save(run, planned, 'asha@example.com', 'planned it');
  await postgresPeople({ pool, now }).invite('new@example.com', 'viewer', 'boss@example.com');
  await postgresFactorySwitch({ pool, now }).set(true, 'boss@example.com', 'repairing');
}

function fresh(id: string, customerId: string) {
  const { version: _v, updatedAt: _u, ...run } = sampleRun({ id, ticketId: id, customerId });
  return run;
}

test('run moves, people changes and the switch come as one list, newest first', async () => {
  const { entries, total } = await audit.page('devx', all);
  assert.equal(total, 4);
  assert.deepEqual(
    entries.map(({ kind, who, did, on }) => [kind, who, did, on]),
    [
      ['factory', 'boss@example.com', 'stopped the factory', 'factory'],
      ['person', 'boss@example.com', 'changed a person', 'new@example.com'],
      ['run', 'asha@example.com', 'received to planned', 'r1'],
      ['run', 'factory', 'new to received', 'r1'],
    ],
  );
  assert.deepEqual([entries[0]?.why, entries[2]?.why], ['repairing', 'planned it']);
  assert.deepEqual(
    entries,
    entries.toSorted((a, b) => (a.at < b.at ? 1 : -1)),
  );
});

test("another customer's run never shows in this customer's list", async () => {
  const { entries } = await audit.page('devx', all);
  assert.ok(entries.every((entry) => entry.on !== 'r2'));
  assert.equal((await audit.page('other', all)).total, 3);
});

test('a window returns its rows and the whole total; past the end it is empty', async () => {
  const second = await audit.page('devx', { limit: 1, offset: 1 });
  assert.deepEqual(
    [second.entries.length, second.entries[0]?.kind, second.total],
    [1, 'person', 4],
  );
  assert.deepEqual(await audit.page('devx', { limit: 50, offset: 99 }), { entries: [], total: 4 });
});
