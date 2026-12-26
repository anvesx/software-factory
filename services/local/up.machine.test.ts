/** The whole factory, joined: real Postgres, git, lock and HTTP. Only the models are fake. */
import assert from 'node:assert/strict';
import test from 'node:test';
import type { RunDetail } from '#contracts/api/console.ts';
import { fakeAgent } from './fake-agent.ts';
import { testFactory } from './test-factory.ts';
import { signIn } from './test-person.ts';
import { up } from './up.ts';

test('a ticket goes from start to closed, over a restart', { timeout: 300_000 }, async (t) => {
  const made = await testFactory();
  const agent = fakeAgent();
  let running = await up(made.settings, { ...made.choices, agent: () => agent });
  t.after(async () => {
    await running.stop();
    await made.drop();
  });

  const owner = await signIn(running.url, 'owner@factory.local');
  const started = await owner.post('/api/runs', { value: 'V1-900' });
  assert.equal(started.status, 200, JSON.stringify(started.body));
  const id = String(started.body.id);
  const planned = await owner.until(id, (run) => run.planHash !== null && run.waitingFor !== null);

  await running.stop();
  running = await up(made.settings, { ...made.choices, agent: () => agent });
  const same = (await owner.get(`/api/runs/${id}`)) as RunDetail;
  assert.equal(same.id, id, 'a restart keeps people signed in');
  const requester = await signIn(running.url, 'owner@factory.local');
  const approver = await signIn(running.url, 'approver@factory.local');
  const after = (await approver.get(`/api/runs/${id}`)) as RunDetail;
  assert.deepEqual([after.state, after.version], [planned.state, planned.version]);

  const plan = { value: planned.planHash };
  const refused = await requester.post(`/api/runs/${id}/approve-plan`, plan);
  assert.equal(refused.status, 403, JSON.stringify(refused.body));
  assert.equal((await approver.post(`/api/runs/${id}/approve-plan`, plan)).status, 200);

  const built = await approver.until(id, (run) => run.waitingFor === 'merge-approval');
  const merge = { value: built.patchId };
  assert.equal((await requester.post(`/api/runs/${id}/approve-merge`, merge)).status, 403);
  assert.equal((await approver.post(`/api/runs/${id}/approve-merge`, merge)).status, 200);

  await approver.until(id, (run) => run.state === 'closed');
  assert.match(await made.onMain('greet.mjs'), /wave/);
});
