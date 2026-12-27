/** Picks the files an install reads: package.json, one lockfile, and the package manager's settings. */

import { readJson } from '../files/read-json.ts';
import type { RepoFiles } from '../files/repo-files.ts';
import { RepoNotReady } from '../not-ready.ts';

export type InstallFiles = Record<string, string>;

const LOCKFILES = ['pnpm-lock.yaml', 'package-lock.json', 'yarn.lock'] as const;

export function findInstallFiles(files: RepoFiles): InstallFiles {
  readJson('package.json', files['package.json']);
  const wanted = ['package.json', oneLockfile(files), 'pnpm-workspace.yaml', '.npmrc'] as const;
  const found: InstallFiles = {};
  for (const name of wanted) {
    const content = files[name];
    if (content !== null) found[name] = content;
  }
  return found;
}

function oneLockfile(files: RepoFiles): (typeof LOCKFILES)[number] {
  const found = LOCKFILES.filter((name) => files[name] !== null);
  if (found.length > 1) throw new RepoNotReady(`found ${found.join(' and ')}; keep one lockfile`);
  if (!found[0]) throw new RepoNotReady(`a lockfile is missing: ${LOCKFILES.join(', ')}`);
  return found[0];
}
