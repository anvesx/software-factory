/** A small factory in temp folders with its own database, three people and one shared repo. */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import pg from 'pg';
import { git } from '#packages/git-room/git.ts';
import { tempDir } from '#packages/test-kit/repo.ts';
import { sampleRepo } from '#packages/test-kit/samples.ts';
import type { Choices } from '../env/choices.ts';
import type { Settings } from '../env/settings.ts';
import { settings } from '../env/settings.ts';
import { freePort } from '../server/free-port.ts';
import { localWorlds } from '../worlds/local-worlds.ts';
import { addPeople, testLogin } from './test-people.ts';
import { oneTicket, sharedRemote } from './test-repo.ts';

export const FACTORY_ENV = `GOOGLE_CLIENT_ID=test-client
GOOGLE_CLIENT_SECRET=test-secret
GCP_PROJECT=test-project
GEMINI_FLASH_MODEL=gemini-3.5-flash
GEMINI_PRO_MODEL=gemini-3.1-pro-preview
GEMINI_CHECK_MODEL=gemini-3.5-flash-lite
PULSE_URLS=https://pulse.test
`;

export async function testFactory() {
  const remote = await sharedRemote();
  const root = await tempDir();
  const ticketsDir = await oneTicket(root);
  const made = await tempSettings(root, remote.url);
  await writeFile(made.envFile, FACTORY_ENV, { mode: 0o600 });
  await addPeople(made.database);
  const choices: Choices = {
    login: testLogin(made.port),
    worlds: localWorlds(made, ticketsDir),
  };
  const onMain = (file: string) => git(['--git-dir', remote.url, 'show', `main:${file}`]);
  const drop = () => dropDatabase(made.database);
  return { settings: made, choices, ticketsDir, remotePath: remote.url, onMain, drop };
}

async function tempSettings(root: string, remotePath: string): Promise<Settings> {
  const repo = {
    ...sampleRepo(),
    remoteUrl: pathToFileURL(remotePath).href,
    fullCheck: ['node', '--test'],
  };
  const database = `factory_local_test_${process.pid}_${Date.now()}`;
  const dataDir = path.join(root, 'data');
  return {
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
}

async function dropDatabase(database: string): Promise<void> {
  const admin = new pg.Client({ connectionString: 'postgres://localhost:5432/postgres' });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${database} WITH (FORCE)`);
  await admin.end();
}
