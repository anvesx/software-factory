/** Which person here a GitHub account belongs to. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { GitHubAccountTaken } from '#contracts/ports/accounts/connections.ts';
import { testStore } from './test-store.ts';

let t: Awaited<ReturnType<typeof testStore>>;
before(async () => {
  t = await testStore();
});
after(() => t?.close());

test('a person is found by the number of the account they signed in with', async () => {
  const userId = await t.addUser('olga');
  assert.equal(await t.store.userOfGitHub(9_876_543_210), null);
  await t.store.saveGitHubAccount(userId, { id: 9_876_543_210, login: 'olga-gh' });
  assert.equal(await t.store.userOfGitHub(9_876_543_210), userId);
});

test('signing in again keeps one account: a new name, or a new account in its place', async () => {
  const userId = await t.addUser('renamed');
  await t.store.saveGitHubAccount(userId, { id: 20, login: 'before' });
  await t.store.saveGitHubAccount(userId, { id: 20, login: 'after' });
  await t.store.saveGitHubAccount(userId, { id: 21, login: 'other' });
  assert.equal(await t.store.userOfGitHub(20), null);
  assert.equal(await t.store.userOfGitHub(21), userId);
});

test("an account that belongs to one person cannot become another person's", async () => {
  const first = await t.addUser('first');
  const second = await t.addUser('second');
  await t.store.saveGitHubAccount(first, { id: 30, login: 'shared' });
  const again = t.store.saveGitHubAccount(second, { id: 30, login: 'shared' });
  await assert.rejects(again, GitHubAccountTaken);
  assert.equal(await t.store.userOfGitHub(30), first);
});

test('disconnecting GitHub forgets the account, so another person may use it', async () => {
  const leaver = await t.addUser('leaver');
  const next = await t.addUser('next');
  await t.store.saveGitHubAccount(leaver, { id: 40, login: 'team' });
  await t.store.dropGitHub(leaver);
  assert.equal(await t.store.userOfGitHub(40), null);
  await t.store.saveGitHubAccount(next, { id: 40, login: 'team' });
  assert.equal(await t.store.userOfGitHub(40), next);
});
