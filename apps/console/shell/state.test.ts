// What the console holds: what the server's answers and refusals do to it, and when it redraws.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeApi } from './api.ts';
import { fakeServer, signedIn } from './fake-server.ts';
import { poll } from './poll.ts';
import { makeStore } from './state.ts';

async function loaded() {
  const server = fakeServer(signedIn());
  let redraws = 0;
  const store = makeStore(makeApi(server.fetch), () => redraws++);
  await store.load();
  await store.open('run 1');
  return { server, store, redraws: () => redraws };
}

test("a refusal shows as the problem, in the server's own words", async () => {
  const { server, store } = await loaded();
  server.answers['GET /api/runs'] = [403, { error: 'A viewer cannot see runs.' }];
  await store.refresh();
  assert.equal(store.state.problem, 'A viewer cannot see runs.');
  assert.equal(store.state.me?.name, 'Ola Owner');
});

test('an answer that says nobody is signed in clears the person and what they saw', async () => {
  const { server, store } = await loaded();
  server.answers['GET /api/runs'] = [401, { error: 'Sign in first.' }];
  await store.refresh();
  assert.equal(store.state.me, null);
  assert.deepEqual([store.state.runs, store.state.selected], [[], null]);
});

test('two equal answers cause one redraw', async () => {
  const { server, store, redraws } = await loaded();
  const before = redraws();
  server.answers['GET /api/runs'] = [200, [{ id: 'run 1', version: 2 }]];
  await store.refresh();
  await store.refresh();
  assert.equal(redraws() - before, 1);
});

test('runs and the open run reload every 2 seconds, but not while the page is hidden', async () => {
  const { server, store } = await loaded();
  let tick = () => {};
  let period = 0;
  let hidden = true;
  const every = (ms: number, run: () => void) => {
    period = ms;
    tick = run;
  };
  poll(store, every, () => hidden);
  const before = server.calls.length;
  tick();
  assert.equal(server.calls.length, before);
  hidden = false;
  tick();
  await new Promise(setImmediate);
  assert.equal(period, 2000);
  const asked = server.calls.slice(before).map((call) => call.url);
  assert.deepEqual(asked.sort(), ['/api/runs', '/api/runs/run%201']);
});
