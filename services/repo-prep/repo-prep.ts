/** Turns a connected GitHub repo into the profile that the steps need to work in it. */
import path from 'node:path';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Sandbox } from '#contracts/ports/sandbox.ts';
import { cachedInstall } from './install-cache.ts';
import { findInstallFiles } from './install-files.ts';
import { isFactoryItself, type ReadFile, readRepoFiles } from './repo-files.ts';
import { readSettings } from './settings.ts';

export { RepoNotReady } from './not-ready.ts';

type RepoPrepOptions = { sandbox: Sandbox; cacheDir: string; selfRepo: RepoProfile };
type ConnectedRepo = { name: string; remoteUrl: string; readFile: ReadFile };

export function repoPrep({ sandbox, cacheDir, selfRepo }: RepoPrepOptions) {
  const running = new Map<string, Promise<string>>();

  async function profileFor({ name, remoteUrl, readFile }: ConnectedRepo): Promise<RepoProfile> {
    const files = await readRepoFiles(readFile);
    if (isFactoryItself(files)) return { ...selfRepo, remoteUrl };

    const { install, ...commands } = readSettings(files['factory.json']);
    const installFiles = findInstallFiles(files);
    const prepared = await cachedInstall(sandbox, cacheDir, install, installFiles, running);
    const alwaysProtected = ['factory.json', ...Object.keys(installFiles)];
    return {
      ...commands,
      name,
      remoteUrl,
      setup: ['cp', '-Rc', path.join(prepared, 'node_modules'), 'node_modules'],
      protectedPaths: [...new Set([...commands.protectedPaths, ...alwaysProtected])],
    };
  }

  return { profileFor };
}
