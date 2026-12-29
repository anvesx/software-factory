/** The status SQL must agree with `runStatus`, and the filter must work before paging. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Run } from '#contracts/handoff/run.ts';
import { testPool } from '#packages/database/test-pool.ts';
import { runStatus } from '#packages/run-status/index.ts';
import { postgresFolders } from './postgres-folders.ts';

const { pool } = await testPool();
const folders = postgresFolders(pool);
const me = { customerId: 'c', ownerId: 'me' };
const createdAt = '2026-03-01T12:00:00.000Z';
const CASES: [string, string | null][] = [
  ['closed', null],
  ['cancelled', null],
  ['failed', null],
  ['paused', null],
  ['building', null],
  ['needs-input', 'answer'],
  ['planned', 'plan-approval'],
];

test('each run state is listed as runStatus says, with its pull requests counted', async () => {
  await seed();

  const all = await folders.page(me, { folderId: 'f1', limit: 100 });
  const found = new Map(all.threads.map((thread) => [thread.id, thread]));

  for (const [index, [state, waitingFor]] of CASES.entries()) {
    const wanted = runStatus({ state, waitingFor } as Run);
    assert.equal(found.get(`t${index}`)?.status, wanted, state);
  }
  assert.equal(found.get('t0')?.pullRequests, 2);
  assert.equal(found.get('chat')?.status, null);
});

test('only the asked states are listed, and a page stays full', async () => {
  const page = await folders.page(me, { folderId: 'f1', limit: 2, shown: ['done', 'chat'] });
  const none = await folders.page(me, { folderId: 'f1', limit: 2, shown: [] });

  assert.deepEqual(page.threads.map((thread) => thread.id).sort(), ['chat', 't0']);
  assert.equal(page.next, null);
  assert.deepEqual(none.threads, []);
});

async function seed() {
  await pool.query(`insert into users (id, email, role, active) values
    ('me', 'me@example.com', 'requester', true)`);
  await folders.create(me, { id: 'f1', name: 'Billing', repo: null, createdAt });
  for (const [index, [state, waitingFor]] of CASES.entries())
    await seedRun(index, state, waitingFor);
  await add('chat', null);
  for (const number of [1, 2, 2]) await seedPull('r0', number);
}

async function seedRun(index: number, state: string, waitingFor: string | null) {
  await pool.query(
    `insert into runs (id,customer_id,ticket_id,repo,state,waiting_for,version,attempt,factory_version,updated_at,parent_branch)
     values ($1,'c',$1,'shop',$2,$3,1,1,'v',$4,'main')`,
    [`r${index}`, state, waitingFor, createdAt],
  );
  await add(`t${index}`, `r${index}`);
}

async function seedPull(runId: string, number: number) {
  await pool.query(
    `insert into evidence (run_id,customer_id,kind,body) values ($1,'c','pull-request',$2)`,
    [runId, { number, url: `https://example.test/${number}` }],
  );
}

function add(id: string, runId: string | null) {
  return folders.add(me, { id, folderId: 'f1', runId, title: id, createdAt });
}
