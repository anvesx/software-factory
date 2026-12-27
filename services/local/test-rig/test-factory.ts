/** A small factory in temp folders with its own database, three people and one shared repo. */

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import pg from 'pg';
import { text } from '#connectors/ticket-source/files/temp-tickets.ts';
import { git } from '#packages/git-room/git.ts';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { sampleRepo } from '#packages/test-kit/samples.ts';
import type { Choices } from '../env/choices.ts';
import type { Settings } from '../env/settings.ts';
import { settings } from '../env/settings.ts';
import { freePort } from '../server/free-port.ts';
import { localWorlds } from '../worlds/local-worlds.ts';
import { addPeople, testLogin } from './test-people.ts';

export const FACTORY_ENV = `GOOGLE_CLIENT_ID=test-client
GOOGLE_CLIENT_SECRET=test-secret
GCP_PROJECT=test-project
GEMINI_FLASH_MODEL=gemini-3.5-flash
GEMINI_PRO_MODEL=gemini-3.1-pro-preview
GEMINI_CHECK_MODEL=gemini-3.5-flash-lite
PULSE_URLS=https://pulse.test
`;

export async function testFactory() {
  const remote = await makeRemote({
    // These two make a connected repo count as the factory's own, so nothing is installed.
    'package.json': '{ "name": "devx-factory", "type": "module" }\n',
    'tools/gate.ts': 'export {};\n',
    'greet.mjs': "export const greet = () => 'hello';\n",
    'test/base.test.mjs': "import test from 'node:test';\ntest('base', () => {});\n",
  });
  const root = await tempDir();
  const ticketsDir = path.join(root, 'tickets');
  const ticket = text('V1-900', {
    type: 'small-feature',
    requester: 'owner@factory.local',
    blockedBy: '',
    paths: 'greet.mjs, test',
  });
  await mkdir(ticketsDir);
  await writeFile(path.join(ticketsDir, 'V1-900.md'), ticket);
  const repo = {
    ...sampleRepo(),
    remoteUrl: pathToFileURL(remote.url).href,
    fullCheck: ['node', '--test'],
  };
  const database = `factory_local_test_${process.pid}_${Date.now()}`;
  const dataDir = path.join(root, 'data');
  const made: Settings = {
    ...settings(),
    repo,
    dataDir,
    envFile: path.join(root, 'factory.env'),
    // The stand-in agents never run it. It only has to be there.
    python: process.execPath,
    // Rooms sit inside a private folder, as they do for real.
    privateDirs: [dataDir],
    homeDir: await tempDir(),
    database,
    port: await freePort(),
    doorPort: 0,
  };
  await writeFile(made.envFile, FACTORY_ENV, { mode: 0o600 });
  await addPeople(database);
  const choices: Choices = {
    login: testLogin(made.port),
    worlds: localWorlds(made, ticketsDir),
  };
  const onMain = (file: string) => git(['--git-dir', remote.url, 'show', `main:${file}`]);
  const drop = async () => {
    const admin = new pg.Client({ connectionString: 'postgres://localhost:5432/postgres' });
    await admin.connect();
    await admin.query(`DROP DATABASE IF EXISTS ${database} WITH (FORCE)`);
    await admin.end();
  };
  return { settings: made, choices, ticketsDir, remotePath: remote.url, onMain, drop };
}
