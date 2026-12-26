/** A real npm and a real pnpm, in the real lock, through a real door. Needs the internet: FACTORY_LIVE=1. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { localLock } from '#connectors/sandbox/local-lock/lock.ts';
import { startModelDoor } from '../model-door/model-door.ts';
import { selfRepo, settings } from './prep-rig.ts';
import { repoPrep } from './repo-prep.ts';

const REGISTRY = 'registry.npmjs.org';
const skip = process.env.FACTORY_LIVE !== '1';

const tools = [
  {
    install: ['npm', 'ci', '--ignore-scripts'],
    lock: ['npm', 'install', '--package-lock-only', '--ignore-scripts'],
  },
  {
    install: ['pnpm', 'install', '--frozen-lockfile', '--ignore-scripts'],
    lock: ['pnpm', 'install', '--lockfile-only', '--ignore-scripts'],
  },
];

for (const { install, lock } of tools) {
  test(`${install[0]} installs a package that then loads`, { skip }, async (t) => {
    const folder = await tempFolder(t);
    const repo = await shop(folder, lock);
    const hosts = new Set<string>();
    const door = await startModelDoor({
      allowedHosts: [REGISTRY],
      port: 0,
      log: ({ host }) => hosts.add(host),
    });
    t.after(() => door.close());
    const homeDir = path.join(folder, 'home');
    await mkdir(homeDir);
    const { profileFor } = repoPrep({
      sandbox: localLock({ doorPort: door.port, privateDirs: [], homeDir }),
      cacheDir: path.join(folder, 'cache'),
      selfRepo,
    });
    const files = await filesOf(repo);
    files['factory.json'] = JSON.stringify({ ...settings, install });
    const { setup } = await profileFor({
      name: 'shop',
      remoteUrl: 'https://github.com/acme/shop.git',
      readFile: async (file) => files[file] ?? null,
    });
    run(setup, repo);
    const loaded = run(['node', '-p', 'require("zod/package.json").version'], repo);
    assert.equal(loaded.trim(), '4.6.7');
    assert.deepEqual([...hosts], [REGISTRY]);
  });
}

async function tempFolder(t: TestContext): Promise<string> {
  const folder = await realpath(await mkdtemp(path.join(tmpdir(), 'real-install-')));
  t.after(() => rm(folder, { recursive: true, force: true }));
  return folder;
}

/** A small repo with one package and its lockfile. */
async function shop(folder: string, lock: string[]): Promise<string> {
  const repo = path.join(folder, 'repo');
  await mkdir(repo);
  const card = { name: 'shop', version: '1.0.0', dependencies: { zod: '4.6.7' } };
  await writeFile(path.join(repo, 'package.json'), JSON.stringify(card));
  run(lock, repo);
  return repo;
}

async function filesOf(repo: string): Promise<Record<string, string>> {
  const entries = await readdir(repo, { withFileTypes: true });
  const names = entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
  const texts = names.map(async (name) => [name, await readFile(path.join(repo, name), 'utf8')]);
  return Object.fromEntries(await Promise.all(texts));
}

function run([program = '', ...args]: string[], cwd: string): string {
  return execFileSync(program, args, { cwd, encoding: 'utf8', stdio: 'pipe' });
}
