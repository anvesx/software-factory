/** Checks notification rows beside a real Postgres run move. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Run } from '#contracts/handoff/run.ts';
import { StaleRun } from '#contracts/ports/work/run-store.ts';
import { testPool } from '#packages/database/test-pool.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { postgresRunStore } from '../postgres-run-store.ts';

const { pool } = await testPool();
const store = postgresRunStore({ pool, now: () => new Date('2026-03-01T12:00:00Z') });
await pool.query(`insert into users (id, email, role, active) values
  ('run-owner', 'run-owner@example.com', 'requester', true),
  ('approver', 'approver@example.com', 'approver', true),
  ('owner', 'owner@example.com', 'owner', true),
  ('admin', 'admin@example.com', 'admin', true),
  ('viewer', 'viewer@example.com', 'viewer', true),
  ('off', 'off@example.com', 'approver', false),
  ('none', 'none@example.com', null, true)`);

test('moves write audiences, skip repeat and stale writes, and settle waits', async () => {
  const plan = await move('plan', { state: 'specified', waitingFor: 'plan-approval' });
  const merge = await move('merge', { state: 'in-review', waitingFor: 'merge-approval' });
  await move('paused', { state: 'paused' }, 'RUN-OWNER@EXAMPLE.COM');
  assert.deepEqual(await recipients('plan'), [
    'admin@example.com',
    'approver@example.com',
    'owner@example.com',
    'run-owner@example.com',
  ]);
  assert.deepEqual(await recipients('merge'), ['admin@example.com', 'owner@example.com']);
  assert.deepEqual(await recipients('paused'), []);
  const unchanged = await store.save(
    plan,
    { ...plan, waitingFor: 'plan-approval' },
    'factory',
    'same',
  );
  assert.equal((await recipients('plan')).length, 4);
  await assert.rejects(
    store.save(plan, { ...plan, waitingFor: null }, 'factory', 'stale'),
    StaleRun,
  );
  await store.save(unchanged, { ...unchanged, waitingFor: null }, 'factory', 'settled');
  assert.deepEqual(await reads('plan'), [true, true, true, true]);
  assert.equal(merge.version, 2);
});

async function move(id: string, change: Partial<Run>, actor = 'factory') {
  const {
    version: _,
    updatedAt: __,
    ...newRun
  } = sampleRun({
    id,
    ticketId: `V1-${id}`,
    ownerId: 'run-owner',
    state: 'building',
    waitingFor: null,
  });
  const run = await store.create(newRun);
  return store.save(run, { ...run, ...change }, actor, 'moved');
}

async function recipients(runId: string): Promise<string[]> {
  const { rows } = await pool.query<{ email: string }>(
    `select u.email from notifications n join users u on u.id = n.user_id
     where n.run_id = $1 order by u.email`,
    [runId],
  );
  return rows.map((row) => row.email);
}

async function reads(runId: string): Promise<boolean[]> {
  const { rows } = await pool.query<{ read: boolean }>(
    'select read_at is not null as read from notifications where run_id = $1 order by user_id',
    [runId],
  );
  return rows.map((row) => row.read);
}
