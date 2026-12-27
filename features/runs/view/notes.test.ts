// Shows how a run tells its readers about the notes people sent to the builder.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunDetail } from '#contracts/api/console.ts';
import { person, setup } from '../start/setup.ts';

const at = '2026-01-01T09:00:00.000Z';

async function started() {
  const app = setup();
  await app.call('POST /api/runs', person('requester'), {}, { value: 'V1-900' });
  const run = await app.store.get('run-1');
  assert.ok(run);
  const see = (me = person('viewer')) =>
    app.call<RunDetail>('GET /api/runs/:id', me, { id: 'run-1' });
  return { evidence: app.store.evidence(run), see };
}

test('a run with no notes shows none', async () => {
  const { see } = await started();
  assert.deepEqual((await see()).notes, []);
});

test('each note says whether the builder has read it', async () => {
  const { evidence, see } = await started();
  for (const id of ['n1', 'n2', 'n3']) {
    await evidence.add('steer-note', { id, author: 'eve@example.com', text: `Note ${id}`, at });
  }
  await evidence.add('steer-read', { ids: ['n1'], worker: 'codex' });
  await evidence.add('steer-read', { ids: ['n3'], worker: 'codex' });
  const seen = (await see()).notes;
  assert.deepEqual(seen[0], { at, author: 'eve@example.com', text: 'Note n1', read: true });
  assert.deepEqual(
    seen.map((note) => note.read),
    [true, false, true],
  );
});

test('someone who steered the work does not see the hidden tests', async () => {
  const { evidence, see } = await started();
  const path = 'greet-hidden.test.mjs';
  const files = [{ path, content: path }];
  await evidence.add('hidden-tests', { worker: 'w', names: [path], files });
  const eve = person('approver', 'eve@example.com');
  assert.match(JSON.stringify((await see(eve)).tests), /greet-hidden/);
  await evidence.add('steer-note', { id: 'n1', author: 'Eve@example.com', text: 'Hi', at });
  assert.doesNotMatch(JSON.stringify((await see(eve)).tests), /greet-hidden/);
});

test('someone whose remark went into a new plan does not see the hidden tests', async () => {
  const { evidence, see } = await started();
  const files = [{ path: 'greet-hidden.test.mjs', content: 'x' }];
  await evidence.add('hidden-tests', { worker: 'w', names: ['greet'], files });
  const eve = person('approver', 'eve@example.com');
  await evidence.add('plan-chat', { author: 'Eve@example.com', text: 'Why?', planHash: 'old' });
  assert.match(JSON.stringify((await see(eve)).tests), /greet-hidden/);
  await evidence.add('plan-note', { author: 'cara@example.com', text: 'Redo', planHash: 'old' });
  assert.doesNotMatch(JSON.stringify((await see(eve)).tests), /greet-hidden/);
});
