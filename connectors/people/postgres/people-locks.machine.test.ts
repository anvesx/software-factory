/** People in Postgres: a change waits for another one that is not finished yet. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { LastAdmin, PersonExists } from '#contracts/ports/accounts/people.ts';
import { testDatabase } from '#packages/database/test-database.ts';
import { postgresPeople } from './postgres-people.ts';

let database: Awaited<ReturnType<typeof testDatabase>>;
let pool: Awaited<ReturnType<typeof database.open>>;
let people: ReturnType<typeof postgresPeople>;

before(async () => {
  database = await testDatabase();
  pool = await database.open();
  people = postgresPeople({ pool, now: () => new Date('2026-01-02T03:04:05.000Z') });
});

after(async () => {
  await pool?.end();
  await database?.drop();
});

/** Runs `other` in an open transaction, starts `ours`, and commits once `ours` waits for it. */
async function whileUnfinished(other: string, values: string[], ours: () => Promise<unknown>) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    await client.query('select pg_advisory_xact_lock(hashtext($1))', ['both@example.com']);
    await client.query(other, values);
    const result = ours().then(
      () => null,
      (error: unknown) => error,
    );
    await untilOneWaits();
    await client.query('commit');
    return await result;
  } finally {
    client.release();
  }
}

async function untilOneWaits() {
  const waiting = `select 1 from pg_stat_activity
    where datname = current_database() and wait_event_type = 'Lock'`;
  for (let look = 0; look < 100; look++) {
    if ((await pool.query(waiting)).rowCount) return;
    await sleep(20);
  }
}

test('the last admin stays, even when the other admin is being switched off right now', async () => {
  const one = await people.invite('one@example.com', 'admin', 'owner');
  const two = await people.invite('two@example.com', 'admin', 'owner');
  const switchOff = 'update users set active = false where id = $1';
  const error = await whileUnfinished(switchOff, [two.id], () =>
    people.change(one.id, { role: 'viewer' }, 'owner'),
  );
  assert.ok(error instanceof LastAdmin, String(error));
});

test('an invite for someone who is being added right now gets PersonExists', async () => {
  const add = 'insert into users (email) values ($1)';
  const error = await whileUnfinished(add, ['both@example.com'], () =>
    people.invite('both@example.com', 'viewer', 'owner'),
  );
  assert.ok(error instanceof PersonExists, String(error));
});

test('a person who comes back with a new name and email is stored with both', async () => {
  await people.signIn({ subject: 'back', email: 'old@example.com', name: 'Old Name' });
  await people.signIn({ subject: 'back', email: 'New@Example.com', name: 'New Name' });
  const stored = (await people.list()).filter((user) => user.email.endsWith('@example.com'));
  const names = stored.map((user) => [user.email, user.name]);
  assert.ok(names.some(([email, name]) => email === 'new@example.com' && name === 'New Name'));
  assert.ok(!names.some(([email]) => email === 'old@example.com'));
});
