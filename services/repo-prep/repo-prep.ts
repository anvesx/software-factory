/** Turns a connected GitHub repo into the profile that the steps need to work in it. */
import path from 'node:path';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import type { ReadFile } from './files/repo-files.ts';
import { isFactoryItself, readRepoFiles } from './files/repo-files.ts';
import { cachedInstall } from './install/install-cache.ts';
import { findInstallFiles } from './install/install-files.ts';
import { readSettings } from './settings.ts';

export { RepoNotReady } from './not-ready.ts';

type RepoPrepOptions = { sandbox: Sandbox; cacheDir: string; selfRepo: RepoProfile };
type ConnectedRepo = { name: string; remoteUrl: string; readFile: ReadFile };
/** The files say nothing about the parent branch: whoever knows the run adds it. */
type Prepared = Omit<RepoProfile, 'parentBranch'>;

export function repoPrep({ sandbox, cacheDir, selfRepo }: RepoPrepOptions) {
  const running = new Map<string, Promise<string>>();

  async function profileFor({ name, remoteUrl, readFile }: ConnectedRepo): Promise<Prepared> {
    const files = await readRepoFiles(readFile);
    if (isFactoryItself(files)) return { ...selfRepo, remoteUrl };

    const { install, ...commands } = readSettings(files['factory.json']);
    const installFiles = findInstallFiles(files);
    const prepared = await cachedInstall({
      sandbox,
      cacheDir,
      command: install,
      files: installFiles,
      running,
    });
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
