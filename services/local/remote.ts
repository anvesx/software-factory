/** Makes the local bare remote the factory works against, from this repo's main. */
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { git } from '#packages/git-room/git.ts';
import type { Settings } from './settings.ts';

export async function makeLocalRemote({ sourceDir, repo }: Settings): Promise<string> {
  const target = fileURLToPath(repo.remoteUrl);
  // It may hold work the factory has merged, so it is never made twice.
  if (existsSync(target)) return `${target} is already there. Delete it to start again.`;
  await mkdir(path.dirname(target), { recursive: true });
  await git(['clone', '-q', '--bare', '--single-branch', '--branch', 'main', sourceDir, target]);
  return `Made ${target} from main.`;
}
