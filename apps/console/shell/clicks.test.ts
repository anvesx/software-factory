// What a click does: which request it sends, with what, and what a second click may not do.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeApi } from './api.ts';
import { makeClicks } from './clicks.ts';
import { fakeServer, signedIn } from './fake-server.ts';
import { makeStore } from './state.ts';

async function page() {
  const server = fakeServer({
    ...signedIn(),
    'POST /api/runs/run%201/approve-plan': [200, { ok: true }],
    'POST /api/runs/run%201/answer': [200, { ok: true }],
  });
  const api = makeApi(server.fetch);
  const store = makeStore(api, () => {});
  await store.load();
  const boxes: Record<string, { value: string }> = { reply: { value: 'Use the blue one.' } };
  const clicks = makeClicks({ api, store, box: (id) => boxes[id] ?? null, visit: () => {} });
  const posts = () => server.calls.filter((call) => call.method === 'POST');
  return { server, store, clicks, boxes, posts };
}

test('approving a plan posts the value shown on the button to that run', async () => {
  const { clicks, posts } = await page();
  await clicks.press({ dataset: { do: 'approve-plan', run: 'run 1', value: 'hash-7' } });
  assert.deepEqual(posts(), [
    { method: 'POST', url: '/api/runs/run%201/approve-plan', body: { value: 'hash-7' } },
  ]);
});

test('what the person typed in the named box is sent as text, and the box empties', async () => {
  const { clicks, posts, boxes } = await page();
  await clicks.press({ dataset: { do: 'answer', run: 'run 1', text: 'reply' } });
  assert.deepEqual(posts()[0]?.body, { text: 'Use the blue one.' });
  assert.equal(boxes.reply?.value, '');
});

test('a second click while the request runs sends nothing, and the button is off', async () => {
  const { clicks, posts } = await page();
  const button = { dataset: { do: 'approve-plan', run: 'run 1' }, disabled: false };
  const first = clicks.press(button);
  assert.equal(button.disabled, true);
  await clicks.press(button);
  await first;
  assert.equal(posts().length, 1);
  assert.equal(button.disabled, false);
});

test('a refused click keeps the typed text and shows why', async () => {
  const { server, store, clicks, boxes } = await page();
  server.answers['POST /api/runs/run%201/answer'] = [409, { error: 'That run moved on.' }];
  await clicks.press({ dataset: { do: 'answer', run: 'run 1', text: 'reply' } });
  assert.equal(store.state.problem, 'That run moved on.');
  assert.equal(boxes.reply?.value, 'Use the blue one.');
});
