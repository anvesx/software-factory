/** Tests for run execution and caching. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sampleRepo } from '#packages/test-kit/samples.ts';
import { connected } from './sample-connections.ts';
import { rig, runOf } from './worlds-rig.ts';

test('a run gets the tickets, the prepared repo and the code host of its owner', async () => {
  const { worlds, prepared } = rig([connected('ana')]);
  const { tickets, repo, codeHost } = await worlds.full(runOf('ana'));
  const address = 'https://x-access-token:login-7-shop@github.com/ana/shop.git';
  assert.equal(codeHost.remoteUrl, address);
  assert.deepEqual(repo, sampleRepo({ name: 'ana/shop', remoteUrl: address }));
  assert.deepEqual(prepared, [{ name: 'ana/shop', remoteUrl: address, packageJson: '{}' }]);
  assert.equal((await tickets.list()).length, 2);
});

test('the same board is used again, so it does not ask Pulse every second', async () => {
  const { worlds, asked } = rig([connected('ana')]);
  await (await worlds.board('ana')).tickets.list();
  await (await worlds.board('ana')).tickets.list();
  await (await worlds.full(runOf('ana'))).tickets.list();
  assert.equal(asked.filter((each) => each.startsWith('https://pulse')).length, 1);
});

test('the prepared repo is kept for half a minute, then prepared again', async () => {
  const { worlds, state, prepared } = rig([connected('ana')]);
  await Promise.all([worlds.full(runOf('ana')), worlds.full(runOf('ana'))]);
  state.now = 29_000;
  await worlds.full(runOf('ana'));
  assert.equal(prepared.length, 1);
  state.now = 31_000;
  await worlds.full(runOf('ana'));
  assert.equal(prepared.length, 2);
});

test('a repo that could not be prepared is tried again', async () => {
  const { worlds, state } = rig([connected('ana')]);
  state.broken = true;
  await assert.rejects(worlds.full(runOf('ana')), /no install/);
  state.broken = false;
  assert.equal((await worlds.full(runOf('ana'))).repo.name, 'ana/shop');
});

test('a changed connection is used at once', async () => {
  const { worlds, state, asked } = rig([connected('ana')]);
  await worlds.full(runOf('ana'));
  state.connections = [connected('ana', { repo: 'blog' })];
  state.token = 'pulse-2';
  const { repo, tickets } = await worlds.full(runOf('ana'));
  assert.equal(repo.name, 'ana/blog');
  await tickets.list();
  assert.match(asked.at(-1) ?? '', /Bearer pulse-2$/);
});

test('two people never share a world', async () => {
  const { worlds } = rig([connected('ana'), connected('ben', { repo: 'blog' })]);
  assert.equal((await worlds.full(runOf('ana'))).repo.name, 'ana/shop');
  assert.equal((await worlds.full(runOf('ben'))).repo.name, 'ana/blog');
});

test('another Pulse project is used at once', async () => {
  const { worlds, state, asked } = rig([connected('ana')]);
  await (await worlds.board('ana')).tickets.list();
  state.connections = [connected('ana', { projectId: 'p2' })];
  await (await worlds.board('ana')).tickets.list();
  assert.match(asked.at(-1) ?? '', /projectId=p2 /);
});

test('a test can put a repo on this computer in place of the one on GitHub', async () => {
  const { worlds } = rig([connected('ana')], ({ repo }) => `/repos/${repo}.git`);
  const { repo, codeHost } = await worlds.full(runOf('ana'));
  assert.deepEqual([repo.remoteUrl, codeHost.remoteUrl], ['/repos/shop.git', '/repos/shop.git']);
});
