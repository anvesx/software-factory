/** Each person's runs use that person's own Pulse board and GitHub repo. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NotConnected } from '#contracts/ports/connections.ts';
import { connected, rig } from './worlds-rig.ts';

const says = (service: string) => (error: unknown) =>
  error instanceof NotConnected && error.message.startsWith(`${service} is not connected`);

test('nothing connected: the person is told to connect Pulse', async () => {
  const { worlds, asked } = rig([]);
  await assert.rejects(worlds.board('ana'), says('Pulse'));
  await assert.rejects(worlds.full('ana'), says('Pulse'));
  await assert.rejects(worlds.tickets('ana'), says('Pulse'));
  assert.deepEqual(asked, []);
});

test('only Pulse connected: the person is told to connect GitHub', async () => {
  const { worlds } = rig([{ ...connected('ana'), github: null }]);
  await assert.rejects(worlds.board('ana'), says('GitHub'));
  await assert.rejects(worlds.full('ana'), says('GitHub'));
});

test('only Pulse connected: the cards can already be read', async () => {
  const { worlds } = rig([{ ...connected('ana'), github: null }]);
  assert.equal((await (await worlds.tickets('ana')).list()).length, 2);
});

test('no GitHub App yet: a run cannot use GitHub', async () => {
  const { worlds, state } = rig([connected('ana')]);
  state.app = null;
  await assert.rejects(worlds.full('ana'), says('GitHub'));
});

test('the board has the cards and the name of the repo, and does not touch GitHub', async () => {
  const { worlds, asked } = rig([connected('ana')]);
  const { tickets, repo } = await worlds.board('ana');
  assert.deepEqual(repo, { name: 'ana/shop' });
  assert.equal((await tickets.list()).length, 2);
  assert.deepEqual(asked, ['https://pulse.example/api/tasks?projectId=p1 Bearer pulse-1']);
});

test('a card belongs to the factory user who linked its creator, and to nobody else', async () => {
  const { worlds } = rig([connected('ana')]);
  const cards = await (await worlds.board('ana')).tickets.list();
  assert.deepEqual(
    cards.map(({ requester }) => requester),
    ['ana@shop.example', 'pulse:pulse-stranger'],
  );
});

test('a link to a different Pulse says nothing about who made a card here', async () => {
  const { worlds } = rig([connected('ben'), connected('ana', { url: 'https://other.example' })]);
  const cards = await (await worlds.board('ben')).tickets.list();
  assert.equal(cards[0]?.requester, 'pulse:pulse-ana');
});

test('someone who links up later is known the next time the board is used', async () => {
  const { worlds, state } = rig([connected('ben')]);
  await (await worlds.board('ben')).tickets.list();
  state.connections = [...state.connections, connected('ana')];
  const cards = await (await worlds.board('ben')).tickets.list();
  assert.equal(cards[0]?.requester, 'ana@shop.example');
});

test('a run gets the tickets, the prepared repo and the code host of its owner', async () => {
  const { worlds, prepared } = rig([connected('ana')]);
  const { tickets, repo, codeHost } = await worlds.full('ana');
  const address = 'https://x-access-token:login-7-shop@github.com/ana/shop.git';
  assert.equal(codeHost.remoteUrl, address);
  assert.deepEqual(repo, { name: 'ana/shop', remoteUrl: address });
  assert.deepEqual(prepared, [{ name: 'ana/shop', remoteUrl: address, packageJson: '{}' }]);
  assert.equal((await tickets.list()).length, 2);
});

test('the same board is used again, so it does not ask Pulse every second', async () => {
  const { worlds, asked } = rig([connected('ana')]);
  await (await worlds.board('ana')).tickets.list();
  await (await worlds.board('ana')).tickets.list();
  await (await worlds.full('ana')).tickets.list();
  assert.equal(asked.filter((each) => each.startsWith('https://pulse')).length, 1);
});

test('the prepared repo is kept for half a minute, then prepared again', async () => {
  const { worlds, state, prepared } = rig([connected('ana')]);
  await Promise.all([worlds.full('ana'), worlds.full('ana')]);
  state.now = 29_000;
  await worlds.full('ana');
  assert.equal(prepared.length, 1);
  state.now = 31_000;
  await worlds.full('ana');
  assert.equal(prepared.length, 2);
});

test('a repo that could not be prepared is tried again', async () => {
  const { worlds, state } = rig([connected('ana')]);
  state.broken = true;
  await assert.rejects(worlds.full('ana'), /no install/);
  state.broken = false;
  assert.equal((await worlds.full('ana')).repo.name, 'ana/shop');
});

test('a changed connection is used at once', async () => {
  const { worlds, state, asked } = rig([connected('ana')]);
  await worlds.full('ana');
  state.connections = [connected('ana', { repo: 'blog' })];
  state.token = 'pulse-2';
  const { repo, tickets } = await worlds.full('ana');
  assert.equal(repo.name, 'ana/blog');
  await tickets.list();
  assert.match(asked.at(-1) ?? '', /Bearer pulse-2$/);
});

test('two people never share a world', async () => {
  const { worlds } = rig([connected('ana'), connected('ben', { repo: 'blog' })]);
  assert.equal((await worlds.full('ana')).repo.name, 'ana/shop');
  assert.equal((await worlds.full('ben')).repo.name, 'ana/blog');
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
  const { repo, codeHost } = await worlds.full('ana');
  assert.deepEqual([repo.remoteUrl, codeHost.remoteUrl], ['/repos/shop.git', '/repos/shop.git']);
});
