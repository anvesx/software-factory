/** The connection store against a real database: the repos of one person. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { RepoNotConnected } from '#contracts/ports/accounts/repos.ts';
import { GITHUB, PULSE, testStore } from '../test-store.ts';

let t: Awaited<ReturnType<typeof testStore>>;
before(async () => {
  t = await testStore();
});
after(() => t?.close());

const ID = GITHUB.repositoryId;
const OTHER = { ...GITHUB, installationId: 2, repositoryId: 5, owner: 'acme', parentBranch: 'dev' };
const reposOf = async (userId: string) => (await t.store.of(userId)).repos;

test('two repos in two organisations are both kept, in name order', async () => {
  const userId = await t.addUser('two');
  await t.store.savePulse(userId, PULSE, 'token');
  await t.store.saveRepo(userId, GITHUB);
  await t.store.saveRepo(userId, OTHER);
  assert.deepEqual(await reposOf(userId), [OTHER, GITHUB]);
  const full = await t.store.complete();
  assert.deepEqual(full, [{ userId, pulse: PULSE, repos: [OTHER, GITHUB] }]);
});

test('saving a repo again updates its name and keeps the chosen branch', async () => {
  const userId = await t.addUser('again');
  await t.store.saveRepo(userId, GITHUB);
  await t.store.setParentBranch(userId, ID, 'release');
  await t.store.saveRepo(userId, { ...GITHUB, installationId: 9, repo: 'renamed' });
  const now = { ...GITHUB, installationId: 9, repo: 'renamed', parentBranch: 'release' };
  assert.deepEqual(await reposOf(userId), [now]);
});

test('a changed branch or a removed repo leaves the other repos and people alone', async () => {
  const userId = await t.addUser('owner');
  const same = await t.addUser('same-repo');
  for (const id of [userId, same]) await t.store.saveRepo(id, GITHUB);
  await t.store.saveRepo(userId, OTHER);
  await t.store.setParentBranch(userId, ID, 'dev');
  assert.deepEqual(await reposOf(same), [GITHUB]);
  await t.store.dropRepo(userId, ID);
  assert.deepEqual(await reposOf(userId), [OTHER]);
  assert.deepEqual(await reposOf(same), [GITHUB]);
});

test("a repo that is not this person's is refused", async () => {
  const userId = await t.addUser('has-it');
  const stranger = await t.addUser('stranger');
  await t.store.saveRepo(userId, GITHUB);
  await assert.rejects(t.store.setParentBranch(stranger, ID, 'dev'), RepoNotConnected);
  await assert.rejects(t.store.dropRepo(stranger, ID), RepoNotConnected);
  assert.deepEqual(await reposOf(userId), [GITHUB]);
});
