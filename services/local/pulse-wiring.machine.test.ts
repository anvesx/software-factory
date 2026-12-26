/** Proves the Pulse settings reach the factory: env file, settings, connector and start-up. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { card, connect, TOKEN } from '#connectors/ticket-source/pulse/fake-pulse.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { tempDir } from '#packages/test-kit/repo.ts';
import { sampleRepo } from '#packages/test-kit/samples.ts';
import { makeFolders, makeParts } from './parts.ts';
import { settings } from './settings.ts';

const env = {
  PULSE_URL: 'https://pulse.example.com',
  PULSE_TOKEN: TOKEN,
  PULSE_PROJECT: 'project-1',
  PULSE_PEOPLE: 'user-1=ana@factory.local',
};

function setEnv(t: TestContext, values: Record<string, string>) {
  const before = process.env;
  process.env = { ...before, ...values };
  t.after(() => {
    process.env = before;
  });
}

test('the settings carry Pulse, and the factory reads its tickets there', async (t) => {
  setEnv(t, env);
  const pulse = await connect(t, [card('A-7')]);
  const chosen = settings();
  assert.equal(chosen.pulse?.projectId, 'project-1');
  const repo = { ...sampleRepo(), remoteUrl: pathToFileURL(await tempDir()).href };
  const made = { ...chosen, repo, dataDir: await tempDir() };
  await makeFolders(made);
  const local = { ...made, pulse: chosen.pulse && { ...chosen.pulse, url: pulse.url } };
  const parts = await makeParts(local, new MemoryRunStore(), 1, {});
  assert.equal((await parts.tickets.get('A-7')).id, 'A-7');
});

test('the factory command reads the Pulse settings file when there is one', async () => {
  const { scripts } = JSON.parse(await readFile('package.json', 'utf8'));
  assert.match(scripts.factory, /--env-file-if-exists=\.factory\/tickets\.env /);
});

test('a half set-up prints one line without the token', () => {
  const main = fileURLToPath(new URL('main.ts', import.meta.url));
  const run = spawnSync(process.execPath, [main, 'nothing'], {
    cwd: path.dirname(main),
    env: { ...process.env, ...env, PULSE_PROJECT: '' },
    encoding: 'utf8',
  });
  assert.equal(run.status, 1);
  assert.equal(run.stderr.trim(), 'Pulse is only partly set up: PULSE_PROJECT is missing');
});
