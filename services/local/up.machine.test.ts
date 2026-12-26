/** The whole factory, joined: real Postgres, git, lock and HTTP. Only the models are fake. */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import test from 'node:test';
import { promisify } from 'node:util';
import type { RunDetail } from '#contracts/api/console.ts';
import { fakeAgent } from './fake-agent.ts';
import { FACTORY_ENV, testFactory } from './test-factory.ts';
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

test('a port in use gives one sentence and a failed exit', { timeout: 60_000 }, async (t) => {
  const made = await testFactory();
  t.after(made.drop);
  const holder = createServer();
  await new Promise<void>((done) => holder.listen(made.settings.port, '127.0.0.1', done));
  t.after(() => holder.close());
  const main = JSON.stringify(new URL('./main.ts', import.meta.url).href);
  const script = `const { command } = await import(${main});
await command(['up'], JSON.parse(process.argv[1]));`;
  const args = ['--input-type=module', '-e', script, JSON.stringify(made.settings)];
  const failed = await promisify(execFile)(process.execPath, args, { timeout: 30_000 }).then(
    () => assert.fail('it started'),
    (error: { code: number; stderr: string }) => error,
  );
  assert.equal(failed.code, 1);
  const port = made.settings.port;
  assert.equal(
    failed.stderr.trim(),
    `Port ${port} is already in use: stop what holds it, then run pnpm factory up again.`,
  );
});

test('each missing setting stops the start with its name', { timeout: 60_000 }, async (t) => {
  const made = await testFactory();
  t.after(made.drop);
  for (const line of FACTORY_ENV.trim().split('\n')) {
    const [name] = line.split('=');
    await writeFile(made.settings.envFile, FACTORY_ENV.replace(`${line}\n`, ''));
    await assert.rejects(up(made.settings), (error: Error) => error.message.includes(`${name} is`));
  }
});

test('a missing Antigravity Python stops the start and says how to get it', async (t) => {
  const made = await testFactory();
  t.after(made.drop);
  const settings = { ...made.settings, python: '/nowhere/python' };
  await assert.rejects(up(settings), /nowhere\/python.*uv venv/s);
});
