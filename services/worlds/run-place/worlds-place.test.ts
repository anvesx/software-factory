/** A run keeps the repo and branch it started with, whatever happens to the connection. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RepoNotConnected } from '#contracts/ports/accounts/repos.ts';
import { connected } from '../sample-connections.ts';
import { rig, runOf } from '../worlds-rig.ts';

function twoRepos(parentBranch = 'main') {
  const one = connected('ana');
  const [first] = one.repos;
  assert.ok(first);
  const shop = { ...first, parentBranch };
  return { ...one, repos: [shop, { ...shop, repositoryId: 3, repo: 'blog' }] };
}

test('every connected repo is offered, and GitHub is asked about the right one', async () => {
  const { worlds, asked } = rig([twoRepos()]);
  const { repos, branchExists } = await worlds.board('ana');
  assert.deepEqual(
    repos.map(({ repo, repositoryId }) => [repo, repositoryId]),
    [
      ['ana/shop', 2],
      ['ana/blog', 3],
    ],
  );
  const [, blog] = repos;
  assert.ok(blog);
  assert.equal(await branchExists(blog, 'gone'), false);
  assert.equal(asked.at(-1), 'branch blog gone');
});

test('a changed parent branch does not move a run that already started', async () => {
  const { worlds, state } = rig([twoRepos()]);
  state.connections = [twoRepos('dev')];
  const { repo } = await worlds.full(runOf('ana'));
  assert.deepEqual([repo.name, repo.parentBranch], ['ana/shop', 'main']);
});

test('runs on two branches of one repo do not share a prepared copy', async () => {
  const { worlds } = rig([twoRepos()]);
  const main = await worlds.full(runOf('ana'));
  const dev = await worlds.full({ ...runOf('ana'), parentBranch: 'dev' });
  assert.deepEqual([main.repo.parentBranch, dev.repo.parentBranch], ['main', 'dev']);
});

test('a run is matched by repo number, and an old run by name in any letter case', async () => {
  const { worlds } = rig([twoRepos()]);
  const renamed = await worlds.full({ ...runOf('ana'), repo: 'ana/old', repositoryId: 3 });
  assert.equal(renamed.repo.name, 'ana/blog');
  const old = await worlds.full({ ...runOf('ana'), repo: 'Ana/BLOG', repositoryId: null });
  assert.equal(old.repo.name, 'ana/blog');
});

test('a repo no longer connected, or a run without an owner, is an error', async () => {
  const { worlds } = rig([twoRepos()]);
  await assert.rejects(worlds.full({ ...runOf('ana'), repositoryId: 9 }), RepoNotConnected);
  await assert.rejects(worlds.full({ ...runOf('ana'), ownerId: null }), /has no owner/);
});
