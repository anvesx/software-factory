import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setup } from './setup.ts';

test('pause and resume need pause, stop needs stop', async () => {
  const { routes } = await setup();
  assert.deepEqual(
    routes.map((r) => `${r.method} ${r.path} ${r.needs}`),
    [
      'POST /api/runs/:id/pause pause',
      'POST /api/runs/:id/resume pause',
      'POST /api/runs/:id/stop stop',
    ],
  );
});

test('a building run pauses, then resumes in building with the same attempt', async () => {
  const { store, post } = await setup();
  assert.deepEqual(await post('pause'), { ok: true });
  assert.equal((await store.get('run-1'))?.resumeState, 'building');
  await post('resume');
  const run = await store.get('run-1');
  assert.deepEqual([run?.state, run?.attempt, run?.waitingFor], ['building', 2, null]);
});

test('the note names the person and holds their text', async () => {
  const { store, post } = await setup();
  await post('stop', { text: 'Wrong ticket' });
  const event = (await store.events('run-1')).at(-1);
  assert.equal(event?.actor, 'asha@example.com');
  assert.equal(event?.note, 'Stopped by Asha (asha@example.com): Wrong ticket');
});
