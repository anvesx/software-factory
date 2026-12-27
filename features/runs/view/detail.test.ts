import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Me, RunDetail } from '#contracts/api/console.ts';
import { moveRun } from '#packages/run-moves/move.ts';
import { person, setup } from '../start/setup.ts';

async function started() {
  const app = setup();
  await app.call('POST /api/runs', person('requester'), {}, { value: 'V1-900' });
  const run = async () => {
    const found = await app.store.get('run-1');
    assert.ok(found);
    return found;
  };
  const to = async (state: Parameters<typeof moveRun>[2]['to'], note = 'ok') =>
    moveRun(app.store, await run(), { to: state, actor: 'factory', note });
  const see = (me: Me = person('viewer')) =>
    app.call<RunDetail>('GET /api/runs/:id', me, { id: 'run-1' });
  return { ...app, run, to, see };
}

const BUILD = [
  'screened',
  'checked',
  'sized',
  'queued',
  'diagnosed',
  'planned',
  'specified',
] as const;

test('a run that went back to building shows two tries for build', async () => {
  const app = await started();
  for (const s of [...BUILD, 'approved', 'building', 'verifying', 'building'] as const) {
    await app.to(s);
  }
  const { stages } = await app.see();
  const of = (id: string) => stages.find((s) => s.id === id);
  assert.deepEqual([of('build')?.tries, of('build')?.state], [2, 'active']);
  assert.deepEqual([of('spec')?.tries, of('intake')?.tries, of('verify')?.state], [1, 1, 'todo']);
});

test('a run in needs-input shows its questions one per line', async () => {
  const app = await started();
  await app.to('needs-input', 'Which total?\nWhich currency?');
  const seen = await app.see();
  assert.deepEqual(seen.questions, ['Which total?', 'Which currency?']);
  assert.equal(seen.stage, 'intake');
  await app.to('received', 'answered');
  assert.deepEqual((await app.see()).questions, []);
});

test('a viewer does not get hidden tests, an approver does, and the diff follows the patch', async () => {
  const app = await started();
  const evidence = app.store.evidence(await app.run());
  const set = (path: string) => ({ worker: 'w', names: [path], files: [{ path, content: path }] });
  await evidence.add('plan', { summary: 's', steps: [], paths: [] });
  await evidence.add('visible-tests', set('seen.ts'));
  await evidence.add('hidden-tests', set('secret.ts'));
  const paths = async (me: Me) => (await app.see(me)).tests.map((t) => `${t.set} ${t.path}`);

  assert.deepEqual(await paths(person('viewer')), ['visible seen.ts']);
  assert.deepEqual(await paths(person('approver')), ['visible seen.ts', 'hidden secret.ts']);
  // Someone who may not approve this plan must not see what it is tested against.
  assert.deepEqual(await paths(person('owner', 'Requester@Example.com')), ['visible seen.ts']);
  await evidence.add('answer', { author: 'admin@example.com', text: 'yes' });
  assert.deepEqual(await paths(person('admin')), ['visible seen.ts']);

  assert.equal((await app.see()).diff, '');
  await evidence.add('patch', { base: 'b', commit: 'c', tree: 't1', patchId: 'p1', worker: 'w' });
  const seen = await app.see();
  assert.deepEqual([seen.diff, seen.patchId, typeof seen.planHash], ['diff of t1', 'p1', 'string']);
});
