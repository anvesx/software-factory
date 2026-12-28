/** Tests: what stops the factory from starting, and the sentence a person gets. */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import test from 'node:test';
import { promisify } from 'node:util';
import { FACTORY_ENV, testFactory } from '../test-rig/test-factory.ts';
import { up } from './up.ts';

test('a port in use gives one sentence and a failed exit', { timeout: 60_000 }, async (t) => {
  const made = await testFactory();
  t.after(made.drop);
  const holder = createServer();
  await new Promise<void>((done) => holder.listen(made.settings.port, '127.0.0.1', done));
  t.after(() => holder.close());
  const main = JSON.stringify(new URL('../main.ts', import.meta.url).href);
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
