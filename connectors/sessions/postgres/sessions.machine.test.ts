/** Sessions in Postgres: the tests for the behaviours the ticket lists. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { testDatabase } from '#packages/database/test-database.ts';
import { postgresSessions } from './postgres-sessions.ts';

let database: Awaited<ReturnType<typeof testDatabase>>;
let pool: Awaited<ReturnType<typeof database.open>>;
let sessions: ReturnType<typeof postgresSessions>;
let newSecret: () => string;
let userId: string;

before(async () => {
  database = await testDatabase();
  pool = await database.open();
  newSecret = () => `secret-${database.now().toISOString()}`;
  sessions = postgresSessions({ pool, now: database.now, newSecret });
  const { rows } = await pool.query<{ id: string }>(
    `insert into users (email, role) values ($1, $2) returning id`,
    ['session@example.com', 'admin'],
  );
  userId = String(rows[0]?.id);
});

after(async () => {
  await pool?.end();
  await database?.drop();
});

test('start returns a secret, and find returns the user', async () => {
  const secret = await sessions.start(userId);
  const user = await sessions.find(secret);
  assert.equal(user?.id, userId);
  assert.equal(user?.email, 'session@example.com');
});

test('find returns null after end', async () => {
  const secret = await sessions.start(userId);
  await sessions.end(secret);
  assert.equal(await sessions.find(secret), null);
});

test('find returns null after endAll', async () => {
  const secret = await sessions.start(userId);
  await sessions.endAll(userId);
  assert.equal(await sessions.find(secret), null);
});

test('find returns null after 12 hours', async () => {
  const secret = await sessions.start(userId);
  for (let i = 0; i < 43200; i++) database.now();
  assert.equal(await sessions.find(secret), null);
});

test('the next sign-in deletes sessions that ran out, and live ones stay', async () => {
  const stored = async () => (await pool.query(`select secret_hash from sessions`)).rows;
  await sessions.endAll(userId);
  await sessions.start(userId);
  for (let i = 0; i < 43200; i++) database.now();
  const live = await sessions.start(userId);
  assert.equal((await stored()).length, 1);
  await sessions.start(userId);
  assert.equal((await stored()).length, 2);
  assert.equal((await sessions.find(live))?.id, userId);
});

test('find returns null after the user is turned off', async () => {
  const secret = await sessions.start(userId);
  await pool.query(`update users set active = false where id = $1`, [userId]);
  assert.equal(await sessions.find(secret), null);
});

test('the secret itself appears nowhere in the sessions table', async () => {
  const secret = await sessions.start(userId);
  const { rows } = await pool.query<{ secret_hash: string }>(`select secret_hash from sessions`);
  for (const row of rows) {
    assert.notEqual(row.secret_hash, secret);
  }
});
