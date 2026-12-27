/** People in Postgres: clashes, dates and changes that are easy to get wrong. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { PersonExists } from '#contracts/ports/accounts/people.ts';
import { testDatabase } from '#packages/database/test-database.ts';
import { postgresPeople } from './postgres-people.ts';

const NOW = new Date('2026-01-02T03:04:05.000Z');
let database: Awaited<ReturnType<typeof testDatabase>>;
let pool: Awaited<ReturnType<typeof database.open>>;
let people: ReturnType<typeof postgresPeople>;

before(async () => {
  database = await testDatabase();
  pool = await database.open();
  people = postgresPeople({ pool, now: () => NOW });
});

after(async () => {
  await pool?.end();
  await database?.drop();
});

test('the first sign-in is recorded, and dates are ISO text', async () => {
  const user = await people.signIn({ subject: 's1', email: 'one@example.com', name: 'One' });
  assert.equal(user.lastSignInAt, NOW.toISOString());
  assert.equal(new Date(user.createdAt).toISOString(), user.createdAt);
  await people.change(user.id, { role: 'viewer' }, 'owner');
  assert.equal((await people.history(user.id))[0]?.at, NOW.toISOString());
});

test('a switched-off admin can be switched on when no other admin exists', async () => {
  const { rows } = await pool.query<{ id: string }>(
    `insert into users (email, role, active) values ('off@example.com', 'admin', false) returning id`,
  );
  const user = await people.change(rows[0]?.id ?? '', { active: true }, 'owner');
  assert.equal(user.active, true);
});

test('two invites for one email at the same moment: one is made, one gets PersonExists', async () => {
  const invite = () => people.invite('twice@example.com', 'viewer', 'owner');
  const results = await Promise.allSettled([invite(), invite(), invite()]);
  const refused = results.filter((result) => result.status === 'rejected');
  assert.equal(refused.length, 2);
  for (const { reason } of refused) assert.ok(reason instanceof PersonExists, String(reason));
});

test('a Google account whose email changed to one already used is refused', async () => {
  await people.signIn({ subject: 's2', email: 'two@example.com', name: 'Two' });
  await people.invite('used@example.com', 'viewer', 'owner');
  const moved = people.signIn({ subject: 's2', email: 'used@example.com', name: 'Two' });
  await assert.rejects(moved, PersonExists);
});

test('two first sign-ins of one person at the same moment give one user', async () => {
  const signIn = () => people.signIn({ subject: 's3', email: 'three@example.com', name: 'Three' });
  const [first, second] = await Promise.all([signIn(), signIn()]);
  assert.equal(first.id, second.id);
});

test('a change that changes nothing leaves no history', async () => {
  const user = await people.invite('same@example.com', 'viewer', 'owner');
  await people.change(user.id, { role: 'viewer', active: true }, 'owner');
  assert.equal((await people.history(user.id)).length, 1);
});
