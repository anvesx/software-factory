/** A real npm and a real pnpm, in the real lock, through a real door. Needs the internet: FACTORY_LIVE=1. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { localLock } from '#connectors/sandbox/local-lock/lock.ts';
import { startModelDoor } from '../../model-door/model-door.ts';
import { selfRepo, settings } from '../prep-rig.ts';
import { repoPrep } from '../repo-prep.ts';
import { filesOf, run, shop, tempFolder } from './real-install-rig.ts';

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
