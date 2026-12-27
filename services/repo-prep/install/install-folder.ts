/** What goes into an install folder before the install, and what must be there after it. */
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { readJson } from '../files/read-json.ts';
import { RepoNotReady } from '../not-ready.ts';
import type { InstallFiles } from './install-files.ts';

export async function writeInstallFiles(folder: string, files: InstallFiles): Promise<void> {
  for (const [name, content] of Object.entries(files)) {
    await writeFile(path.join(folder, name), content);
  }
}

/** A repo without dependencies gets an empty folder, so its set-up command still has one to copy. */
export async function checkPackages(folder: string): Promise<void> {
  const packages = path.join(folder, 'node_modules');
  if (existsSync(packages)) return;
  const text = await readFile(path.join(folder, 'package.json'), 'utf8');
  const { dependencies, devDependencies } = readJson('package.json', text);
  if (dependencies || devDependencies) {
    throw new RepoNotReady('The install ended without a node_modules folder.');
  }
  await mkdir(packages);
}
