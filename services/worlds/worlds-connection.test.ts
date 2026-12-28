/** Tests for connections and board setup. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import { connected } from './sample-connections.ts';
import { rig, runOf } from './worlds-rig.ts';

const says = (service: string) => (error: unknown) =>
  error instanceof NotConnected && error.message.startsWith(`${service} is not connected`);

test('nothing connected: the person is told to connect Pulse', async () => {
  const { worlds, asked } = rig([]);
  await assert.rejects(worlds.board('ana'), says('Pulse'));
  await assert.rejects(worlds.full(runOf('ana')), says('Pulse'));
  await assert.rejects(worlds.tickets('ana'), says('Pulse'));
  assert.deepEqual(asked, []);
});

test('only Pulse connected: the person is told to connect GitHub', async () => {
  const { worlds } = rig([{ ...connected('ana'), repos: [] }]);
  await assert.rejects(worlds.board('ana'), says('GitHub'));
  await assert.rejects(worlds.full(runOf('ana')), says('GitHub'));
});

test('only Pulse connected: the cards can already be read', async () => {
  const { worlds } = rig([{ ...connected('ana'), repos: [] }]);
  assert.equal((await (await worlds.tickets('ana')).list()).length, 2);
});

test('no GitHub App yet: a run cannot use GitHub', async () => {
  const { worlds, state } = rig([connected('ana')]);
  state.app = null;
  await assert.rejects(worlds.full(runOf('ana')), says('GitHub'));
});

test('the board has the cards and the name of the repo, and does not touch GitHub', async () => {
  const { worlds, asked } = rig([connected('ana')]);
  const { tickets, repos } = await worlds.board('ana');
  assert.deepEqual(repos, [{ repo: 'ana/shop', repositoryId: 2, parentBranch: 'main' }]);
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
