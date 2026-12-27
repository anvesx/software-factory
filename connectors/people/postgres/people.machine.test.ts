/** People in Postgres: tests for change, LastAdmin protection, and session cleanup. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { LastAdmin, NoSuchPerson } from '#contracts/ports/accounts/people.ts';
import { testDatabase } from '#packages/database/test-database.ts';
import { postgresPeople } from './postgres-people.ts';

let database: Awaited<ReturnType<typeof testDatabase>>;
let pool: Awaited<ReturnType<typeof database.open>>;
let people: ReturnType<typeof postgresPeople>;

before(async () => {
  database = await testDatabase();
  pool = await database.open();
  people = postgresPeople({ pool, now: database.now });
});

after(async () => {
  await pool?.end();
  await database?.drop();
});

test('two admins each remove the other at the same moment: exactly one succeeds', async () => {
  const a = await people.invite('a@example.com', 'admin', 'owner');
  const b = await people.invite('b@example.com', 'admin', 'owner');
  const results = await Promise.allSettled([
    people.change(a.id, { role: 'viewer' }, b.id),
    people.change(b.id, { role: 'viewer' }, a.id),
  ]);
  const failed = results.filter((r) => r.status === 'rejected');
  assert.equal(failed.length, 1);
  assert.ok((failed[0] as PromiseRejectedResult).reason instanceof LastAdmin);
});

test('change on an unknown id throws NoSuchPerson', async () => {
  await assert.rejects(people.change('unknown-id', { role: 'admin' }, 'someone'), NoSuchPerson);
});

test('change throws LastAdmin when it would leave no active admin', async () => {
  const only = await people.invite('only-admin@example.com', 'admin', 'owner');
  for (const { id, role } of await people.list())
    if (role === 'admin' && id !== only.id) await people.change(id, { role: 'viewer' }, 'owner');
  await assert.rejects(people.change(only.id, { role: 'viewer' }, 'owner'), LastAdmin);
  await assert.rejects(people.change(only.id, { active: false }, 'owner'), LastAdmin);
  assert.equal((await people.get(only.id))?.role, 'admin');
  assert.equal((await people.history(only.id)).length, 1);
});

test('signIn updates name and email but not role or active', async () => {
  await pool.query(`insert into users (email, role, active) values ($1, $2, false)`, [
    'update@example.com',
    'viewer',
  ]);
  const user = await people.signIn({
    subject: 'google-upd',
    email: 'update@example.com',
    name: 'Updated',
  });
  assert.equal(user.name, 'Updated');
  assert.equal(user.role, 'viewer');
  assert.equal(user.active, false);
});

test('turning a user off deletes their sessions', async () => {
  const { rows } = await pool.query<{ id: string }>(
    `insert into users (email, role) values ($1, $2) returning id`,
    ['off@example.com', 'viewer'],
  );
  const offId = String(rows[0]?.id);
  await pool.query(
    `insert into sessions (secret_hash, user_id, expires_at) values ($1, $2, now() + interval '12 hours')`,
    ['hash-off', offId],
  );
  await people.change(offId, { active: false }, 'owner');
  const { rows: remaining } = await pool.query(`select * from sessions where user_id = $1`, [
    offId,
  ]);
  assert.equal(remaining.length, 0);
});
