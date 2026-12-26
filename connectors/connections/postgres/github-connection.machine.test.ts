/** The connection store against a real database: GitHub links, sign-ins and the App. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { GITHUB, NOW, testStore } from './test-store.ts';

let t: Awaited<ReturnType<typeof testStore>>;
before(async () => {
  t = await testStore();
});
after(() => t?.close());

const at = (ms: number) => new Date(NOW.getTime() + ms).toISOString();

test('a GitHub link comes back with its ids as numbers', async () => {
  const userId = await t.addUser('linker');
  await t.store.saveGitHub(userId, GITHUB);
  assert.deepEqual((await t.store.of(userId)).github, GITHUB);
});

test('a grant comes back until the moment it expires', async () => {
  const userId = await t.addUser('granted');
  assert.equal(await t.store.grant(userId), null);
  await t.store.saveGrant(userId, { token: 'grant-secret', expiresAt: at(1) });
  assert.deepEqual(await t.store.grant(userId), { token: 'grant-secret', expiresAt: at(1) });
  const { rows } = await t.pool.query('select * from github_grants');
  assert.ok(!JSON.stringify(rows).includes('grant-secret'));
  await t.store.saveGrant(userId, { token: 'grant-secret', expiresAt: at(0) });
  assert.equal(await t.store.grant(userId), null);
});

test('dropGrant keeps the link, and dropGitHub removes the link and the grant', async () => {
  const userId = await t.addUser('leaver');
  const stays = await t.addUser('stays');
  const grant = { token: 'token', expiresAt: at(60_000) };
  for (const id of [userId, stays]) {
    await t.store.saveGitHub(id, GITHUB);
    await t.store.saveGrant(id, grant);
  }
  await t.store.dropGrant(userId);
  assert.equal(await t.store.grant(userId), null);
  assert.deepEqual((await t.store.of(userId)).github, GITHUB);
  await t.store.saveGrant(userId, grant);
  await t.store.dropGitHub(userId);
  assert.equal(await t.store.grant(userId), null);
  assert.equal((await t.store.of(userId)).github, null);
  assert.deepEqual(await t.store.grant(stays), grant);
});

test('there is one GitHub App, with its secrets sealed', async () => {
  assert.equal(await t.store.gitHubApp(), null);
  const app = {
    id: 7,
    slug: 'factory',
    clientId: 'c',
    clientSecret: 'app-secret',
    privateKey: 'pem',
  };
  await t.store.saveGitHubApp(app);
  assert.deepEqual(await t.store.gitHubApp(), app);
  await t.store.saveGitHubApp({ ...app, id: 8 });
  assert.equal((await t.store.gitHubApp())?.id, 8);
  const { rows } = await t.pool.query('select * from github_app');
  assert.equal(rows.length, 1);
  assert.ok(!JSON.stringify(rows).includes('app-secret'));
});
