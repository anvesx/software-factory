/** The connection store against a real database: Pulse tokens and who is fully connected. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import { VaultFailed } from '#contracts/ports/accounts/vault.ts';
import { GITHUB, PULSE, testStore } from './test-store.ts';

let t: Awaited<ReturnType<typeof testStore>>;
before(async () => {
  t = await testStore();
});
after(() => t?.close());

test('a new person has no connections', async () => {
  const userId = await t.addUser('new');
  assert.deepEqual(await t.store.of(userId), { userId, pulse: null, github: null });
});

test('a saved Pulse token comes back, and no column holds it', async () => {
  const userId = await t.addUser('saver');
  await t.store.savePulse(userId, PULSE, 'pulse-secret');
  assert.equal(await t.store.pulseToken(userId), 'pulse-secret');
  assert.deepEqual((await t.store.of(userId)).pulse, PULSE);
  const { rows } = await t.pool.query('select * from pulse_links where user_id = $1', [userId]);
  assert.equal(rows.length, 1);
  assert.ok(!JSON.stringify(rows).includes('pulse-secret'));
});

test('saving Pulse again replaces the link and the token', async () => {
  const userId = await t.addUser('changer');
  await t.store.savePulse(userId, PULSE, 'first');
  await t.store.savePulse(userId, { ...PULSE, projectId: 'proj-2' }, 'second');
  assert.equal(await t.store.pulseToken(userId), 'second');
  assert.equal((await t.store.of(userId)).pulse?.projectId, 'proj-2');
});

test('another person has no Pulse token, and a dropped one is gone', async () => {
  const userId = await t.addUser('dropper');
  const other = await t.addUser('other');
  await t.store.savePulse(userId, PULSE, 'token');
  await assert.rejects(t.store.pulseToken(other), NotConnected);
  await t.store.dropPulse(userId);
  await assert.rejects(t.store.pulseToken(userId), NotConnected);
});

test('a sealed token copied into another row does not open', async () => {
  const owner = await t.addUser('owner');
  const thief = await t.addUser('thief');
  await t.store.savePulse(owner, PULSE, 'owner-token');
  await t.store.savePulse(thief, PULSE, 'thief-token');
  await t.pool.query(
    `update pulse_links set sealed_token =
       (select sealed_token from pulse_links where user_id = $1) where user_id = $2`,
    [owner, thief],
  );
  await assert.rejects(t.store.pulseToken(thief), VaultFailed);
});

test('complete lists only active people with a role who connected both', async () => {
  const both = async (id: string, role: string | null, active = true) => {
    await t.addUser(id, role, active);
    await t.store.savePulse(id, PULSE, 'token');
    await t.store.saveGitHub(id, GITHUB);
  };
  await both('full-requester', 'requester');
  await both('full-viewer', 'viewer');
  await both('full-no-role', null);
  await both('full-turned-off', 'admin', false);
  await t.store.saveGitHub(await t.addUser('only-github'), GITHUB);
  const full = await t.store.complete();
  assert.deepEqual(full.map((one) => one.userId).sort(), ['full-requester', 'full-viewer']);
  assert.deepEqual(full[0]?.github, GITHUB);
  assert.deepEqual(full[0]?.pulse, PULSE);
});
