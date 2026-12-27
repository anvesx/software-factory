/** People in Postgres: tests for sign-in, invite and history behaviours. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { PersonExists } from '#contracts/ports/accounts/people.ts';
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

test('a user made by hand signs in and keeps the admin role', async () => {
  await pool.query(`insert into users (email, role) values ($1, $2)`, [
    'Asha@Example.com',
    'admin',
  ]);
  const user = await people.signIn({
    subject: 'google-123',
    email: 'asha@example.com',
    name: 'Asha',
  });
  assert.equal(user.role, 'admin');
  assert.equal(user.email, 'asha@example.com');
});

test('a stranger signs in and gets no role; signing in again gives the same id', async () => {
  const first = await people.signIn({
    subject: 'google-456',
    email: 'new@example.com',
    name: 'New User',
  });
  assert.equal(first.role, null);
  const second = await people.signIn({
    subject: 'google-456',
    email: 'new@example.com',
    name: 'New User',
  });
  assert.equal(second.id, first.id);
});

test('a second Google subject with a claimed email is refused', async () => {
  await people.signIn({ subject: 'google-789', email: 'taken@example.com', name: 'First' });
  await assert.rejects(
    people.signIn({ subject: 'google-other', email: 'taken@example.com', name: 'Second' }),
    PersonExists,
  );
});

test('history lists the invite and each change with who did it, in order', async () => {
  const invited = await people.invite('hist@example.com', 'viewer', 'owner');
  await people.change(invited.id, { role: 'admin' }, 'upgrader');
  const history = await people.history(invited.id);
  assert.equal(history.length, 2);
  assert.equal(history[0]?.note, 'invite');
  assert.equal(history[1]?.by, 'upgrader');
});

test('invite on a used email in another letter case throws PersonExists', async () => {
  await people.invite('Case@Example.com', 'viewer', 'owner');
  await assert.rejects(people.invite('case@example.com', 'admin', 'owner'), PersonExists);
});
